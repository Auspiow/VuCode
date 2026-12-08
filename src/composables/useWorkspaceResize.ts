import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from 'vue'

export interface PaneWidths {
  files: number
  dependencies: number
}

type Pane = keyof PaneWidths

interface Drag {
  pane: Pane
  pointerId: number
  startX: number
  startWidth: number
}

export const MIN_PANE_WIDTH = 160
const MIN_EDITOR_WIDTH = 320
const KEYBOARD_STEP = 16

export function useWorkspaceResize(
  workspace: Readonly<Ref<HTMLElement | null>>,
  savedWidths: Ref<Partial<PaneWidths>>,
) {
  const availableWidth = ref(0)
  const defaultWidths = shallowRef<PaneWidths>({
    files: MIN_PANE_WIDTH,
    dependencies: MIN_PANE_WIDTH,
  })
  const drag = shallowRef<Drag>()
  let observer: ResizeObserver | undefined

  onMounted(() => {
    const element = workspace.value
    if (!element) return

    const style = getComputedStyle(element)
    defaultWidths.value = {
      files: Number.parseFloat(style.getPropertyValue('--files-pane-default')),
      dependencies: Number.parseFloat(style.getPropertyValue('--dependencies-pane-default')),
    }
    const dividerWidth = Number.parseFloat(style.getPropertyValue('--workspace-divider-width'))
    const measure = () => {
      availableWidth.value = element.clientWidth - 2 * dividerWidth
    }

    measure()
    observer = new ResizeObserver(measure)
    observer.observe(element)
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    stopDrag()
  })

  const sideBudget = computed(() =>
    Math.max(2 * MIN_PANE_WIDTH, availableWidth.value - MIN_EDITOR_WIDTH),
  )

  const widths = computed(() => {
    const files = clampWidth(
      savedWidths.value.files ?? defaultWidths.value.files,
      sideBudget.value - MIN_PANE_WIDTH,
    )
    const dependencies = clampWidth(
      savedWidths.value.dependencies ?? defaultWidths.value.dependencies,
      sideBudget.value - files,
    )
    return { files, dependencies }
  })

  const maxWidths = computed(() => ({
    files: sideBudget.value - widths.value.dependencies,
    dependencies: sideBudget.value - widths.value.files,
  }))

  const paneStyles = computed(() => {
    if (!availableWidth.value) return undefined

    return {
      '--files-pane-width': `${widths.value.files}px`,
      '--dependencies-pane-width': `${widths.value.dependencies}px`,
    }
  })

  function resize(pane: Pane, width: number) {
    savedWidths.value = {
      ...widths.value,
      [pane]: clampWidth(width, maxWidths.value[pane]),
    }
  }

  function startDrag(event: PointerEvent, pane: Pane) {
    const handle = event.currentTarget
    if (!(handle instanceof HTMLElement) || !event.isPrimary || event.button !== 0 || drag.value) {
      return
    }

    event.preventDefault()
    handle.focus({ preventScroll: true })
    handle.setPointerCapture(event.pointerId)
    drag.value = {
      pane,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: widths.value[pane],
    }

    window.addEventListener('pointermove', moveDrag)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    window.addEventListener('lostpointercapture', endDrag)
    window.addEventListener('blur', stopDrag)
  }

  function moveDrag(event: PointerEvent) {
    const active = drag.value
    if (active?.pointerId !== event.pointerId) return
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      stopDrag()
      return
    }

    const distance = event.clientX - active.startX
    resize(active.pane, active.startWidth + (active.pane === 'files' ? distance : -distance))
  }

  function endDrag(event: PointerEvent) {
    if (drag.value?.pointerId === event.pointerId) stopDrag()
  }

  function stopDrag() {
    drag.value = undefined
    window.removeEventListener('pointermove', moveDrag)
    window.removeEventListener('pointerup', endDrag)
    window.removeEventListener('pointercancel', endDrag)
    window.removeEventListener('lostpointercapture', endDrag)
    window.removeEventListener('blur', stopDrag)
  }

  function resizeWithKeyboard(event: KeyboardEvent, pane: Pane) {
    const direction = pane === 'files' ? 1 : -1
    const current = widths.value[pane]

    switch (event.key) {
      case 'ArrowLeft':
        resize(pane, current - direction * KEYBOARD_STEP)
        break
      case 'ArrowRight':
        resize(pane, current + direction * KEYBOARD_STEP)
        break
      case 'Home':
        resize(pane, MIN_PANE_WIDTH)
        break
      case 'End':
        resize(pane, maxWidths.value[pane])
        break
      default:
        return
    }

    event.preventDefault()
  }

  return { drag, widths, maxWidths, paneStyles, startDrag, resizeWithKeyboard }
}

function clampWidth(width: number, maximum: number) {
  return Math.min(Math.max(width, MIN_PANE_WIDTH), maximum)
}
