---
title: "Tutorial: Build a To-Do App"
description: "Build a complete FerroUI application step by step with declarative Rust components, signals, list filtering, keyboard submission, and theme switching."
---

This tutorial builds a small, complete to-do application from scratch using FerroUI's declarative Rust API (`ferroui-view` with `rsx!`, `#[component]`, and `use_signal`). You will wire text input, list rendering, filter state, item completion, and light/dark theme switching into a single runnable desktop app.

## 1. Create the project

Create a new binary crate and add `ferroui-view` with the desktop host and Fluent theme:

```sh
cargo new ferroui-todo
cd ferroui-todo
```

Update `Cargo.toml`:

```toml
[package]
name = "ferroui-todo"
version = "0.1.0"
edition = "2021"

[dependencies]
ferroui-view = { version = "=0.6.0", features = ["desktop"] }
```

## 2. Define the state model

Keep UI state plain and cloneable so signals and keyed lists stay simple. Each task carries a stable numeric ID, a title, and a completion flag, alongside an enum for the active filter:

```rust
use ferroui_view::prelude::*;

#[derive(Clone, Debug, PartialEq, Eq)]
struct TodoItem {
    id: u64,
    title: String,
    done: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Filter {
    All,
    Active,
    Completed,
}
```

## 3. Build the root component

Use `#[component]` and `use_signal` to hold the draft input text, item list, next ID counter, and active filter. Signals update only the bindings that read them, so toggling one row does not rebuild unrelated controls:

```rust
#[component]
fn TodoApp() -> Element {
    let draft = use_signal(String::new);
    let next_id = use_signal(|| 3u64);
    let filter = use_signal(|| Filter::All);
    let items = use_signal(|| {
        vec![
            TodoItem { id: 1, title: "Read FerroUI docs".into(), done: true },
            TodoItem { id: 2, title: "Build a cross-platform app".into(), done: false },
        ]
    });

    let add_item = move || {
        let text = draft.get().trim().to_owned();
        if text.is_empty() {
            return;
        }
        let id = next_id.get();
        next_id.set(id + 1);
        items.update(|list| list.push(TodoItem { id, title: text, done: false }));
        draft.set(String::new());
    };

    let active_count = use_memo(move || items.with(|list| list.iter().filter(|i| !i.done).count()));
    let visible = use_memo(move || {
        let current = filter.get();
        items.with(|list| {
            list.iter()
                .filter(|item| match current {
                    Filter::All => true,
                    Filter::Active => !item.done,
                    Filter::Completed => item.done,
                })
                .cloned()
                .collect::<Vec<_>>()
        })
    });

    rsx! {
        StackPanel { spacing: 16.0, margin: Thickness::uniform(24.0),
            TextBlock { text: "Tasks", font_size: 26.0, font_weight: FontWeight::Bold }

            // Add-task row
            Grid { column_definitions: "*,Auto", column_spacing: 8.0,
                TextBox {
                    placeholder_text: "What needs to be done?",
                    text: draft.get(),
                    on_text_changed: move |value| draft.set(value),
                }
                Button {
                    grid_column: 1,
                    content: "Add",
                    on_click: move |_| add_item(),
                }
            }

            // Filter bar
            StackPanel { orientation: Orientation::Horizontal, spacing: 8.0,
                Button { content: "All", on_click: move |_| filter.set(Filter::All) }
                Button { content: "Active", on_click: move |_| filter.set(Filter::Active) }
                Button { content: "Completed", on_click: move |_| filter.set(Filter::Completed) }
            }

            // Task list
            ScrollViewer { max_height: 320.0,
                StackPanel { spacing: 8.0,
                    for item in visible.get() {
                        TodoRow {
                            key: item.id,
                            item: item.clone(),
                            on_toggle: move |id| {
                                items.update(|list| {
                                    if let Some(entry) = list.iter_mut().find(|i| i.id == id) {
                                        entry.done = !entry.done;
                                    }
                                });
                            },
                            on_delete: move |id| {
                                items.update(|list| list.retain(|i| i.id != id));
                            },
                        }
                    }
                }
            }

            // Footer summary
            StackPanel { orientation: Orientation::Horizontal, spacing: 12.0,
                TextBlock { text: format!("{} remaining", active_count.get()) }
                Button {
                    content: "Clear completed",
                    on_click: move |_| items.update(|list| list.retain(|i| !i.done)),
                }
            }
        }
    }
}
```

## 4. Extract a reusable row component

Splitting each task into a child `#[component]` with a stable `key: item.id` lets the reconciler reuse row controls as items are added, filtered, or removed:

```rust
#[component]
fn TodoRow(
    item: TodoItem,
    on_toggle: EventHandler<u64>,
    on_delete: EventHandler<u64>,
) -> Element {
    let id = item.id;
    rsx! {
        Border {
            corner_radius: CornerRadius::uniform(8.0),
            padding: Thickness::new(12.0, 8.0, 12.0, 8.0),
            Grid { column_definitions: "*,Auto", column_spacing: 8.0,
                CheckBox {
                    content: item.title,
                    is_checked: Some(item.done),
                    on_is_checked_changed: move |_| on_toggle.call(id),
                }
                Button {
                    grid_column: 1,
                    content: "Remove",
                    on_click: move |_| on_delete.call(id),
                }
            }
        }
    }
}
```

## 5. Launch the desktop window

Wire `TodoApp` into `main.rs` with `ferroui_view::launch` and run it with `cargo run`:

```rust
fn main() {
    ferroui_view::launch("FerroUI Tasks", || rsx! { TodoApp {} });
}
```

```sh
cargo run
```

## Next steps

- Persist tasks to disk using [Dialogs, file pickers & storage]({{BASE}}/guides/dialogs-and-files/).
- Add async loading or background sync with [Async work & UI updates]({{BASE}}/guides/async/).
- Explore the full workspace reference sample in [`samples/TodoMvc`](https://github.com/wieslawsoltes/FerroUI/tree/{{COMMIT}}/samples/TodoMvc) and [Components & hooks]({{BASE}}/declarative/components/).
- Package the same component for the web with [Browser & WebAssembly]({{BASE}}/platforms/browser/) or shrink the release binary with [Binary size]({{BASE}}/performance/size/).
