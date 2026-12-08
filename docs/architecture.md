# VuCode architecture

The workbench owns view state. Vue Router owns the selected file path. Project imports and dependency analysis operate on the same in-memory source files, and browser storage holds user-entered notes.

## Module dependencies

```mermaid
flowchart LR
  Main[main.ts] --> Router[Vue Router]
  Router --> App[App.vue]
  App --> Workspace[ProjectWorkspace.vue]
  App --> Import[Project import and file search composables]
  Import --> Loaders[Fixture, folder and ZIP loaders]
  Workspace --> Views[Tree, editor, graph, inspector and notes]
  Workspace --> Worker[Dependency analysis worker]
  Worker --> Analyzer[Parser and resolver]
  Loaders --> Model[Project types]
  Analyzer --> Model
  Views --> Model
```

## Import and analysis

```mermaid
flowchart LR
  Input[Folder or ZIP chosen in browser] --> Reader[Read supported text files]
  Fixture[Bundled example] --> Import[Project import state]
  Reader --> Import
  Import --> Source[In-memory source project]
  Source --> Explorer[File explorer and code editor]
  Source --> Worker[Analysis worker]
  Worker --> Result[Nodes, edges and diagnostics]
  Result --> Graph[Graph and dependency inspector]
  Result --> Export[JSON export]
```

## File selection

```mermaid
flowchart LR
  Events[File tree, file tabs, graph or inspector] --> Open[Open file]
  Open --> Router[Router file query]
  History[Browser history] --> Router
  Router --> Selected[Selected project file]
  Selected --> Code[Code viewer]
  Selected --> Dependencies[Graph selection and dependency inspector]
  Selected --> Notes[Learning note for the file and collection]
```
