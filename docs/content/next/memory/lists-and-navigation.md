---
title: "Lists and navigation"
description: "What virtualization keeps in memory, what happens to a recycled container and its images, large data sets, TreeDataGrid, and how Frame page caching and back stacks own pages."
---

Lists and navigation decide how many views exist at once. A virtualized list creates controls only for the items in view, and a `Frame` keeps only the pages its cache mode asks for. The data behind them is owned by your collections and view models, and that is where long-lived memory usually is.

## What a virtualized list keeps

| Owner | Holds |
| --- | --- |
| Your collection (`ItemsSource`) | Every item, for as long as the collection holds it |
| The panel's realized elements | One container, with the controls built from its data template, for each item in or near the viewport |
| The panel's recycle pool | Containers that left the viewport, cleared, ready for reuse |

`VirtualizingStackPanel` (the default panel of `ListBox`), `ItemsStackPanel` (the default panel of `ListView`, built on `VirtualizingStackPanel`), and `ItemsRepeater` realize containers for the visible range plus a small buffer. The number of containers follows the size of the viewport, not the size of the collection, so ten thousand items cost ten thousand data objects and a few dozen sets of controls.

### When a container is recycled

- **Items controls.** `VirtualizingStackPanel` asks the items control to clear the container (`ItemsControl::clear_container_for_item_override`): a content control loses its `Content` and `ContentTemplate`, a headered control its `Header`, local `DataContext` is cleared, and the container is hidden and pushed to the recycle pool. The container no longer references the item or the controls generated for it. `ItemsControl::container_clearing` and `container_prepared` let a view take part, for example to cancel an image download for the container.
- **ItemsRepeater.** The repeater raises `element_clearing` with the element and its old data context, clears the data context it set on the element, and returns the element to its `RecyclePool` through the element factory. Bindings to the old item go empty.
- **The pool.** Pooled containers stay alive for reuse, together with their composition visuals, so that showing them again is cheap. Both `VirtualizingStackPanel` and `ItemsRepeater`'s `RecyclePool` cap pooled containers at 64 entries per recycle key so sudden viewport shrinks do not retain unbounded pools, and the panel releases its pool when it leaves the tree.
- **The item.** Nothing in recycling touches the item. An image, a large string, or a cache stored in the item view model stays in memory as long as the item does.

### Images in list items

For a list of images, the item should hold what identifies the image (a URL, a file path, an id) and the view should load the image on demand. The simplest way is to use [`VirtualImage` or `VirtualImageLoader`]({{BASE}}/catalog/virtual-image/) from `ferroui-controls-virtual-image`, which handles viewport gating, offscreen handle release, scroll debouncing, DPI-quantized decode sizing, and bounded LRU caching automatically.

If you manage `Image` controls manually:

1. When a container is prepared for an item (`container_prepared`, `ItemsRepeater`'s element preparation, or a declarative row component), start loading the image for that item at the row's display size; see [images from the network]({{BASE}}/memory/images/#images-from-the-network).
2. When the container is cleared (`container_clearing`, `element_clearing`, or the component's cleanup), abort the load and clear the image's `Source`.
3. If scrolling back should not reload images, keep a cache with a limit: the encoded bytes of recently shown items, or decoded thumbnails for a bounded window around the viewport.

Storing an `Rc<Bitmap>` in each item view model keeps every decoded image for as long as the collection exists, whether or not it is visible. Do that only when the list is small or the images are tiny.

### Data templates

A `DataTemplate` is shared; each realized container builds its own controls from it. What a template creates for one item is owned by that item's container and is released or reused with it.

### TreeDataGrid

`TreeDataGrid` virtualizes rows and cells in the same way: cells are realized for the visible part, and recycled in bounded pools. Detaching or disposing cells clears model references and breaks parent-child cycles, and its presentation releases a column it drops by calling `IDisposableColumn::dispose` on columns that implement it, which is where a custom column releases what it holds. Its row models refer to your model objects, which your collection owns.

### Large data sets

- Prefer one notifying collection that is updated in place (`ObservableCollection`, or a DynamicData pipeline bound to a list) over replacing the collection; a replaced collection is freed only after every view has switched to the new one.
- A DynamicData pipeline owns its caches until its subscription is disposed; see [Events, bindings, and subscriptions]({{BASE}}/memory/subscriptions/).
- A non-virtualizing panel (`StackPanel` inside a `ScrollViewer`, a `WrapPanel`) creates controls for every item. Use it only for small lists.

## Navigation

### Frame and its page cache

`Frame` creates a `FramePage` for each navigation, or reuses one from its cache. `FramePage::navigation_cache_mode` decides what the frame keeps:

| Mode | The frame keeps the page |
| --- | --- |
| `Disabled` (the default) | No. A new page is created for each navigation, and the old one is dropped when the frame shows the next, unless your code holds it. |
| `Enabled` | Yes, in a cache of `Frame::cache_size` pages (10 by default), one page per page type, the least recently shown dropped first. |
| `Required` | Yes, for the life of the frame, one per page type, whatever the cache size. |

Lowering `cache_size` drops the pages beyond the new size at once; a size of 0 admits no new pages to the cache.

Because the cache holds one page per type, a catalog that shows every item with the same page type and `Enabled` reuses a single page instance: the page receives each new item in `on_navigated_to` and replaces its content, so the previous item's image is released when it is replaced.

### The back stack

The back and forward stacks hold `PageStackEntry` values: the page type, the navigation parameter, and the transition. They do not hold pages; going back creates the page again unless it is cached. The parameter is kept as it is, by identity, so pass small values (an id, a URL, a record) rather than objects that own large data. A bitmap or a view passed as a parameter lives as long as its entry in the back stack.

### The page's own lifetime

- Start work for the page in `on_navigated_to` and stop it in `on_navigated_from`: abort downloads, drop subscriptions, stop timers.
- A cached page is navigated from and to again without being recreated; release large content in `on_navigated_from` if the page should stay cached but small.
- A page that subscribes to something longer-lived (the application, a service) must release the subscription, or that object keeps the page alive even after the frame dropped it.

### Other navigation models

- `ReactiveUI`'s router keeps the view models of its navigation stack; the views are created by the view host and follow its content. A view model in the stack lives until it is popped.
- The declarative router of `ferroui-view` mounts the component of the current route; a component that is removed ends its owner and runs its cleanups.

## Public APIs and controls

- [ListBox]({{BASE}}/controls/reference/listbox/), [ListView]({{BASE}}/controls/reference/listview/), and [ItemsRepeater]({{BASE}}/catalog/repeater/) — virtualized lists.
- [TreeDataGrid]({{BASE}}/catalog/treedatagrid/) — virtualized rows and columns.
- [Navigation]({{BASE}}/guides/navigation/) and [lists & collections]({{BASE}}/guides/collections/) — the task guides.
