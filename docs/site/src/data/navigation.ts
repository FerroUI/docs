// The table of contents of the documentation: each group is a sidebar section and a card of the
// topic directory, each item a [title, slug] pair. Every authored page must appear here (the
// verifier checks it); a page that moves keeps its old address in the version's redirects.json.
const sharedTopics = [
 {id:'getting-started',title:'Get started',description:'Install FerroUI, run a sample, and create your first application in declarative Rust or XAML.',items:[['Install & run','start/installation'],['Your first application','start/first-application'],['Project templates','start/templates'],['Declarative Rust or XAML?','start/choose-ui'],['Interactive playground','start/playground']]},
 {id:'how-it-works',title:'How it works',description:'What FerroUI is, why it is built the way it is, its architecture, and the patterns it supports.',items:[['Introduction','overview/introduction'],['Why FerroUI','overview/why-ferroui'],['Architecture','overview/architecture'],['Inside the framework','overview/internals'],['Programming patterns','overview/patterns'],['Status & support','overview/status']]},
 {id:'concepts',title:'Concepts',description:'The object model, properties, layout, input, styling, resources, binding, threads, and rendering that every view builds on.',items:[['Application model','concepts/application-model'],['Objects & properties','concepts/properties'],['Layout & sizing','concepts/layout'],['Input & routed events','concepts/input'],['Styles & templates','concepts/styling'],['Resources','concepts/resources'],['Data binding','concepts/binding'],['Threads & the dispatcher','concepts/threading'],['Rendering & the compositor','concepts/compositor']]},
 {id:'declarative',title:'Declarative Rust UI',description:'Write views with builders or rsx!, signals, and React-like components with hooks.',items:[['Builders, rsx! & signals','declarative/overview'],['Components & hooks','declarative/components'],['Typed forms','declarative/typed-forms'],['Lists, async data & routing','declarative/patterns'],['Styles, themes & motion','declarative/styling'],['Hot reload & inspector','declarative/tools'],['Coming from React','declarative/react']]},
 {id:'xaml',title:'Compiled XAML',description:'Write views in XAML that the build compiles to Rust, with code-behind and x:Bind, and combine them with components.',items:[['Write XAML','xaml/overview'],['Compile or load XAML','xaml/compilation'],['Classes & code-behind','xaml/code-behind'],['Compiled bindings & x:Bind','xaml/x-bind'],['Components with XAML','declarative/xaml-interop']]},
 {id:'data',title:'Data & actions',description:'Connect view models, commands, forms, lists, navigation, and asynchronous work.',items:[['MVVM & view models','guides/mvvm'],['Commands & buttons','guides/commands'],['Forms & validation','guides/forms'],['Lists & collections','guides/collections'],['Navigation','guides/navigation'],['Async work & UI updates','guides/async'],['Subscription lifetimes','guides/subscriptions']]},
 {id:'reactive',title:'Reactive & MVVM libraries',description:'Rx, DynamicData, ReactiveUI, Splat, and dependency injection.',items:[['Rx, DynamicData & ReactiveUI','reactive/overview'],['ReactiveUI views & routing','reactive/reactiveui'],['Dependency injection & Splat','reactive/dependency-injection']]},
 {id:'controls',title:'Controls',description:'Find a control, and use the libraries built on the control set.',items:[['Control gallery','controls'],['Controls by category','catalog/overview'],['Choose a control','guides/choosing-controls'],['WinUI controls','catalog/winui'],['Text & rich text','catalog/text'],['TreeDataGrid','catalog/treedatagrid'],['ItemsRepeater','catalog/repeater'],['Charts','catalog/charts'],['Color picker','catalog/color-picker'],['Inking','catalog/inking'],['Video, camera & QR','catalog/media'],['3D','catalog/3d'],['Code editor','catalog/code-editor'],['Docking','catalog/dock'],['Ribbon','catalog/ribbon'],['On-screen keyboard','catalog/keyboard'],['Custom controls','catalog/custom-controls']]},
 {id:'theming',title:'Theming',description:'The five themes, light, dark, and high contrast, theme trimming, effects, and animations.',items:[['Themes','theming/themes'],['Theme trimming','theming/trimming'],['Effects & materials','theming/effects'],['Animations & visual states','theming/animations']]},
 {id:'rendering',title:'Rendering',description:'Choose a renderer: Skia, Vello, or the native Quartz and Direct2D renderers.',items:[['Choose a renderer','rendering/overview'],['Skia','rendering/skia'],['Vello','rendering/vello'],['Quartz & Direct2D','rendering/native']]},
 {id:'platforms',title:'Platforms',description:'Run and ship on macOS, Windows, Linux, iOS, Android, the browser, and without a screen.',items:[['Desktop','platforms/desktop'],['Windows','platforms/windows'],['Linux','platforms/linux'],['iOS & Android','platforms/mobile'],['Browser & WebAssembly','platforms/browser'],['Headless & VNC','platforms/headless']]},
 {id:'text',title:'Text',description:'Fonts and web fonts, shaping and rendering, and prepared text.',items:[['Fonts & web fonts','text/fonts'],['Shaping & rendering','text/shaping'],['Prepared text','text/prepared-text']]},
 {id:'features',title:'Behaviors, localization & accessibility',description:'Attach interactions, translate the interface, and support every user.',items:[['Behaviors & interactions','behaviors/overview'],['Localization','localization/overview'],['Keyboard & accessibility','accessibility/overview']]},
 {id:'tools',title:'Tools',description:'Inspect, reload, test, and diagnose a running application, and edit XAML visually.',items:[['Developer tools','tools/devtools'],['MCP & automation','tools/mcp'],['Hot reload','tools/hot-reload'],['Visual designer','tools/designer'],['Testing','tools/testing'],['Troubleshooting','tools/troubleshooting']]},
 {id:'interop',title:'Interop',description:'Use FerroUI from C and other languages through its C ABI.',items:[['The C ABI','interop/c-abi'],['Other languages','interop/languages'],['Custom controls & shipping','interop/custom-controls']]},
 {id:'performance',title:'Size & performance',description:'Build profiles, panic strategy, binary size, and measuring an application.',items:[['Build profiles','performance/build-profiles'],['Binary size','performance/size'],['Measure performance & size','performance/measure']]},
 {id:'whats-new',title:'What’s new',description:'Read what each FerroUI release added, how to use it, and how to migrate.',items:[['All releases','releases/history'],['What’s new in 0.6','releases/whats-new'],['What’s new in 0.5','releases/whats-new/0-5'],['What’s new in 0.4','releases/whats-new/0-4'],['What’s new in 0.3','releases/whats-new/0-3'],['What’s new in 0.2','releases/whats-new/0-2'],['What’s new in 0.1','releases/whats-new/0-1']]},
 {id:'reference',title:'Reference & releases',description:'Look up public APIs and crates, check version guarantees, and read where FerroUI comes from.',items:[['Public Rust API','api'],['Control reference','controls/reference'],['Crate index','reference/crates'],['Versions & migration','releases/versions'],['Release policy','releases/policy'],['Origins & attribution','start/origins'],['Contribute to the docs','tools/contributing']]},
];
// Releases keep only the pages that apply to them; `next` adds guides for features landed on main
// toward 0.7.0 (ProGPU and C ABI host-driven embedding).
export function topicsFor(version: string) {
 if (version !== 'next') return sharedTopics;
 return sharedTopics.map((group) => {
  if (group.id === 'rendering') {
   return {
    ...group,
    description: 'Choose a renderer: Skia, Vello, ProGPU, or the native Quartz and Direct2D renderers.',
    items: [...group.items, ['ProGPU', 'rendering/progpu']],
   };
  }
  if (group.id === 'interop') {
   return {
    ...group,
    description: 'Use FerroUI from C and other languages through its C ABI, or embed views in a host window or Flutter app.',
    items: [...group.items, ['Host-driven loop & embedding', 'interop/embedding']],
   };
  }
  return group;
 });
}
export const commonTasks = [
 ['Write a component','declarative/components','rsx!, hooks, the reconciler'],
 ['Follow state with signals','declarative/overview','Signals, memos, effects, two-way values'],
 ['Load data in a component','declarative/patterns','use_future, suspense, error boundaries'],
 ['Bind a text field','concepts/binding','Signals, bindings, notifications'],
 ['Handle a button click','guides/commands','Handlers, commands, async actions'],
 ['Display a list','guides/collections','Keyed lists, items, templates'],
 ['Style a control','concepts/styling','Styles, selectors, themes'],
 ['Fix a layout problem','concepts/layout','Sizing, alignment, panels'],
 ['Understand the architecture','overview/architecture','Layers, the frame pipeline, crates'],
];
