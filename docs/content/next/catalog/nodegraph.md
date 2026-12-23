---
title: "Node graph engine and editor"
description: "Grasshopper-style DataTree parametric evaluation engine, headless GraphRuntime host API, extensible component library, and native-control FerroUI visual node editor in ferroui-nodegraph."
---

`ferroui-nodegraph` is a standalone parametric graph and data-tree evaluation engine paired with an optional interactive FerroUI visual editor and an optional physics component library. Its Grasshopper-style model combines typed ports, branched `DataTree` structures, automatic lacing, reusable clusters, checked JSON serialization, and stock native inline controls.

Applications can embed the evaluation engine headlessly without any UI dependencies (`default-features = false`), mount the full interactive canvas with `node_graph_editor`, or supply custom command chrome such as a toolbar or ribbon via `node_graph_editor_with_chrome`.

## Enable `ferroui-nodegraph`

```toml
[dependencies]
# Interactive visual editor (enables the `ferroui` feature by default).
ferroui-nodegraph = "=0.7.0-preview.1"

# Headless graph evaluation engine and GraphRuntime only (no UI dependencies).
ferroui-nodegraph = { version = "=0.7.0-preview.1", default-features = false }

# Interactive editor plus built-in ferroui-physics simulation nodes.
ferroui-nodegraph = { version = "=0.7.0-preview.1", features = ["ferroui", "physics"] }
```

| Feature | Default | What it enables |
| --- | --- | --- |
| `ferroui` | Yes | Interactive canvas (`WireBackdropLayer`), `node_graph_editor`, `node_graph_editor_with_chrome`, `GraphEditorContext`, `GraphEditorCommand`, inline stock controls, minimap, search, diagnostics, and automatic theme-root exports |
| `physics` | No | Parametric `ferroui-physics` component library (`register_physics_nodes`, `extract_physics_blueprint`, `CompiledPhysicsBlueprint`, and five simulation templates) |

## Data trees, lacing, and incremental evaluation

Every wire carries a `DataTree`: an ordered collection of `DataPath` branches (such as `{0;1}`) containing typed `Value` items. Components declare each input's `ParamAccess` (`Item`, `List`, or `Tree`) and support per-port `ParamModifier` flags (`Flatten`, `Graft`, `Reverse`, `Simplify`) as well as explicit `DataMatching` lacing:

- **`LongestList` (default):** repeats the final item of shorter lists to match the longest list.
- **`ShortestList`:** stops at the length of the shortest input list.
- **`CrossReference`:** streams the Cartesian product across inputs using temporary storage proportional to the input count.

`evaluate_graph(&mut graph, &registry, time_secs)` builds edge indices once per solution, evaluates only dirty components and their downstream consumers in deterministic topological order, clears downstream caches on empty/disabled/failed/cyclic inputs, and isolates cycles so unrelated subgraphs still evaluate. Components whose `NodeComponent::is_time_dependent` returns `true` (including `params.time` and expressions referencing `t`) reevaluate on each tick, and time dependence propagates through reusable `ClusterComponent` sub-graphs.

## Headless host integration with `GraphRuntime`

Use `GraphRuntime` to execute graphs in services, pipelines, tests, or non-editor UIs without initializing a window or theme:

```rust
use ferroui_nodegraph::prelude::*;
use std::sync::Arc;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let registry = Arc::new(NodeRegistry::with_standard_library());
    let mut graph = NodeGraph::new("Measurement service");
    let stats = graph.add_node(&registry, "analysis.statistics", 0.0, 0.0).unwrap();

    let mut runtime = GraphRuntime::new(graph, registry)?;
    runtime.bind_input("measurements", stats, 0)?;
    runtime.bind_output("mean", stats, 2)?;

    let mut values = DataTree::new();
    values.insert_branch(
        DataPath::from_slice(&[0, 11]),
        vec![Value::Int(20), Value::Int(22), Value::Int(24)],
    );
    assert!(runtime.set_input("measurements", values.clone())?);
    assert_eq!(runtime.evaluate(0.0)?.errors, 0);
    assert_eq!(
        runtime.output("mean")?.first_item().and_then(Value::as_float),
        Some(22.0)
    );

    // Equal normalized inputs are no-ops and evaluate zero nodes.
    assert!(!runtime.set_input("measurements", values)?);
    assert_eq!(runtime.evaluate(0.0)?.evaluated_nodes, 0);
    Ok(())
}
```

Key runtime guarantees:

- **Atomic typed batches:** `set_inputs` validates the entire batch (names, type coercion via `coerce_port_value`, and finite numbers) before mutating any binding. Invalid batches leave the runtime unchanged.
- **Freshness-checked outputs:** `output(name)` rejects unevaluated, invalidated, or failed source results (`GraphRuntimeError::FailedOutput`) while keeping unaffected outputs readable.
- **Structural validation without execution:** `validate_graph(&graph, &registry)` returns a deterministically ordered `GraphValidationReport` of `GraphDiagnostic` items covering unknown components, port bounds, defaults, widget ranges, incompatible or duplicate wires, and cycles.
- **Validated graph swaps:** `replace_graph` and `edit_graph` verify that existing host bindings remain valid before committing the replacement.

Run the complete standalone example:

```sh
cargo run -p ferroui-nodegraph --no-default-features --example hosted_pipeline
```

## Standard library, text/analysis nodes, and templates

`NodeRegistry::with_standard_library()` registers parameter widgets (`params.slider`, `params.toggle`, `params.button`, `params.panel`, `params.color`, `params.graph_mapper`, `params.md_slider`, `params.path_mapper`, `params.param_viewer`, `params.time`), math and expression evaluation, logic, sets, vectors, geometry, and 14 text and statistical analysis components (`text.split`, `text.lines`, `text.trim`, `text.uppercase`, `text.lowercase`, `text.replace`, `text.join`, `text.to_number`, `text.format_number`, `text.length`, `text.contains`, `analysis.statistics`, `analysis.moving_average`, `analysis.normalize`).

- **Reusable general-purpose examples (`GraphExampleKind::ALL`):** `DataAnalysis`, `TextLabels`, `GeometryPattern`, `SignalStudy`, and `DecisionRules` — each builds a fresh `GraphExample` with named `GraphExampleOutput` descriptors and `GraphPreviewKind` hints (`Values`, `Line`, `ClosedCurve`).
- **Optional physics library (`physics` feature):** call `register_physics_nodes` to add rigid bodies, joints, cloth, soft bodies, force fields, and scene compilation (`extract_physics_blueprint`), plus five complete `PhysicsGraphTemplate` presets (`Attractor`, `Pendulum`, `Orbit`, `Bridge`, `Wind`).

## Checked JSON serialization

Definitions serialize to a versioned, zero-dependency JSON format with `try_graph_to_json(&graph)` and `graph_from_json(&json, &registry)`:

```rust
use ferroui_nodegraph::prelude::*;

fn round_trip() -> Result<NodeGraph, String> {
    let registry = NodeRegistry::with_standard_library();
    let mut graph = NodeGraph::new("Motion settings");
    let slider = graph.add_node(&registry, "params.slider", 20.0, 20.0).unwrap();
    graph.try_configure_slider(slider, "Stiffness", 180.0, 10.0, 600.0, 1.0, false)?;

    let json = try_graph_to_json(&graph)?;
    graph_from_json(&json, &registry)
}
```

Serialization retains input defaults, port modifiers, lacing, preview and disabled flags, node geometry, wire display modes, groups, and full floating-point precision, while rejecting non-finite numbers, opaque custom payloads, unknown components, duplicate IDs, cycles, and unsupported schema versions before mutating any graph.

## Interactive FerroUI visual editor

With the `ferroui` feature enabled, `node_graph_editor` mounts a complete canvas backed by stock native controls (`Button`, `ToggleButton`, `Slider`, `NumberBox`, `TextBox`, `ComboBox`, `ListBox`, menus, command bars, and `ContentDialog`) using the application's active theme with zero local style overrides. `ferroui-nodegraph` exports the 22 native controls it instantiates as theme roots so applications using [theme trimming]({{BASE}}/theming/trimming/) retain all required control templates automatically.

### Editor interactions and workflows

| Interaction | Behavior |
| --- | --- |
| Double-click canvas or `F4` | Open fuzzy component search; pressing `Space` during a wire drag filters to compatible components and auto-connects in one undo transaction |
| `F3` or `Ctrl/Cmd+F` | Find existing components by name, nickname, ID, text, or error and frame the match |
| `F2` | Open the adaptive selection inspector (docks right at width >= 980 DIPs, bottom on narrow panes) to edit custom names, numeric slider ranges, data matching, and typed input defaults |
| `F5` | Recompute once even while live solving is paused |
| `F8` | Open structural and evaluation diagnostics and jump to any affected component |
| `Ctrl/Cmd+C`, `V`, `D`, `Shift+V` | Platform clipboard copy/paste/duplicate with ID remapping, plus checked JSON definition insertion dialog |
| `Right` / `Middle` drag, wheel | Pan and pointer-anchored zoom over a `MatrixTransform` canvas without re-laying out nodes |
| `Shift`-wire / `Ctrl`-wire / `Alt`-click | Append source / remove traced wire / disconnect all sources in one undo transaction; double-click a wire to insert a relay |

### Custom command chrome (`node_graph_editor_with_chrome`)

Replace the default top menu and command bar while keeping the canvas, context menus, search popup, selection inspector, dialogs, and undo stack intact:

```rust
use ferroui_nodegraph::{
    node_graph_editor_with_chrome, GraphEditorCommand, GraphEditorContext, NodeGraph, NodeRegistry,
};
use ferroui_view::prelude::*;
use std::{cell::RefCell, rc::Rc};

pub fn editor_with_toolbar(
    graph: Rc<RefCell<NodeGraph>>,
    registry: Rc<NodeRegistry>,
    on_evaluated: Rc<dyn Fn(&NodeGraph)>,
) -> Element {
    node_graph_editor_with_chrome(
        graph,
        registry,
        on_evaluated,
        Rc::new(|editor: GraphEditorContext| {
            let undo_state = editor.clone();
            let undo_action = editor.clone();
            let add_action = editor.clone();
            let props_action = editor.clone();
            wrap_panel()
                .margin(8.0)
                .item_spacing(8.0)
                .line_spacing(8.0)
                .child(
                    button()
                        .content("Undo")
                        .is_enabled(move || undo_state.can_execute(GraphEditorCommand::Undo))
                        .on_click(move |_| {
                            undo_action.execute(GraphEditorCommand::Undo);
                        }),
                )
                .child(button().content("Add component").on_click(move |_| {
                    add_action.open_component_search();
                }))
                .child(button().content("Properties").on_click(move |_| {
                    props_action.toggle_properties();
                }))
                .into_element()
        }),
    )
}
```

`GraphEditorContext` exposes `can_execute`, `is_checked`, `execute`, selection counts/summaries, `registry()`, `add_component`, `open_component_search`, `show_properties` / `toggle_properties` / `properties_open`, `available_size`, `focus_canvas`, and `is_alive`. Fluent Motion Studio (`samples/PhysicsSandbox`) uses this exact entry point to host a native [`FerroRibbon`]({{BASE}}/catalog/ribbon/) with contextual Selection tabs, Quick Access commands, KeyTips, and `Alt+Q` command/component search without adding any Ribbon dependency to `ferroui-nodegraph`.

## Samples, C ABI, and benchmarks

- **Motion Studio Data & geometry workspace:** `FERROUI_START_PAGE=data cargo run --profile fast-release -p physics-sandbox`
- **Motion Studio Parametric physics workspace:** `FERROUI_START_PAGE=nodegraph cargo run --profile fast-release -p physics-sandbox`
- **Evaluator benchmark:** `cargo bench -p ferroui-nodegraph --no-default-features --bench evaluation`
- **C ABI support:** `ferroui-nodegraph` is exposed as an opt-in, pay-for-use area (`nodegraph`) in `ferroui-capi-frameworks` (`include/ferroui_nodegraph.h`).

## Public APIs

- [`ferroui-nodegraph`]({{BASE}}/api/ferroui-nodegraph/) — crate reference, `NodeGraph`, `DataTree`, `DataPath`, `NodeRegistry`, `GraphRuntime`, `validate_graph`, `node_graph_editor`, and `node_graph_editor_with_chrome`.
- [Physics engine and UI motion]({{BASE}}/guides/physics/) — `ferroui-physics` engine and live UI/compositor integration.
- [Ribbon]({{BASE}}/catalog/ribbon/) — `FerroRibbon` adaptive command bar used by Motion Studio's graph chrome adapter.
- Full engineering reference in the repository: [nodegraph.md](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/nodegraph.md).
