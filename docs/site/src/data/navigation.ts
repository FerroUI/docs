// The table of contents of the documentation: each group is a sidebar section and a card of the
// topic directory, each item a [title, slug] pair. Every authored page must appear here (the
// verifier checks it); a page that moves keeps its old address in the version's redirects.json.
const sharedTopics = [
 {id:'getting-started',title:'Get started',description:'Install FerroUI, run a sample, and create your first application in declarative Rust or XAML.',items:[['Install & run','start/installation'],['Your first application','start/first-application'],['Project templates','start/templates'],['Declarative Rust or XAML?','start/choose-ui'],['Interactive playground','start/playground']]},
 {id:'how-it-works',title:'How it works',description:'What FerroUI is, why it is built the way it is, its architecture, and the patterns it supports.',items:[['Introduction','overview/introduction'],['Why FerroUI','overview/why-ferroui'],['Architecture','overview/architecture'],['Inside the framework','overview/internals'],['Programming patterns','overview/patterns'],['Status & support','overview/status']]},
 {id:'concepts',title:'Concepts',description:'The application model, layout, styling, resources, and data binding that every view builds on.',items:[['Application model','concepts/application-model'],['Layout & sizing','concepts/layout'],['Styles & themes','concepts/styling'],['Resources','concepts/resources'],['Data binding','concepts/binding']]},
 {id:'declarative',title:'Declarative Rust UI',description:'Write views with builders or rsx!, signals, and React-like components with hooks.',items:[['Builders, rsx! & signals','declarative/overview'],['Components & hooks','declarative/components'],['Lists, async data & routing','declarative/patterns'],['Styles, themes & motion','declarative/styling'],['Hot reload & inspector','declarative/tools'],['Coming from React','declarative/react']]},
 {id:'xaml',title:'Compiled XAML',description:'Write views in XAML that the build compiles to Rust, load markup at run time, and combine it with components.',items:[['Write XAML','xaml/overview'],['Compile or load XAML','xaml/compilation'],['Components with XAML','declarative/xaml-interop']]},
 {id:'data',title:'Data & actions',description:'Connect view models, commands, forms, lists, navigation, and asynchronous work.',items:[['MVVM & view models','guides/mvvm'],['Commands & buttons','guides/commands'],['Forms & validation','guides/forms'],['Lists & collections','guides/collections'],['Navigation','guides/navigation'],['Async work & UI updates','guides/async'],['Subscription lifetimes','guides/subscriptions'],['Dependency injection','reactive/dependency-injection']]},
 {id:'controls',title:'Controls',description:'Find a control, and use the libraries built on the control set.',items:[['Control gallery','controls'],['Choose a control','guides/choosing-controls'],['TreeDataGrid','catalog/treedatagrid'],['Charts','catalog/charts'],['Docking','catalog/dock'],['Video, camera & QR','catalog/media'],['Custom controls','catalog/custom-controls']]},
 {id:'features',title:'Behaviors, text & localization',description:'Attach interactions, flow text, translate the interface, and support every user.',items:[['Behaviors & interactions','behaviors/overview'],['Prepared text','text/prepared-text'],['Localization','localization/overview'],['Keyboard & accessibility','accessibility/overview']]},
 {id:'platforms',title:'Platforms',description:'Run and ship on the desktop, on iOS and Android, and in the browser.',items:[['Desktop','platforms/desktop'],['Browser & WebAssembly','platforms/browser'],['iOS & Android','platforms/mobile']]},
 {id:'tools',title:'Tools',description:'Inspect, test, and diagnose a running application, and edit XAML visually.',items:[['Developer tools','tools/devtools'],['MCP & automation','tools/mcp'],['Visual designer','tools/designer'],['Testing','tools/testing'],['Troubleshooting','tools/troubleshooting']]},
 {id:'performance',title:'Size & performance',description:'Build profiles, panic strategy, binary size, and measuring an application.',items:[['Build profiles','performance/build-profiles'],['Measure performance & size','performance/measure']]},
 {id:'whats-new',title:'What’s new',description:'Read what each FerroUI release added, how to use it, and how to migrate.',items:[['All releases','releases/history'],['What’s new in 0.6','releases/whats-new'],['What’s new in 0.5','releases/whats-new/0-5'],['What’s new in 0.4','releases/whats-new/0-4'],['What’s new in 0.3','releases/whats-new/0-3'],['What’s new in 0.2','releases/whats-new/0-2'],['What’s new in 0.1','releases/whats-new/0-1']]},
 {id:'reference',title:'Reference & releases',description:'Look up public APIs and crates, check version guarantees, and read where FerroUI comes from.',items:[['Public Rust API','api'],['Control reference','controls/reference'],['Crate index','reference/crates'],['Versions & migration','releases/versions'],['Release policy','releases/policy'],['Origins & attribution','start/origins'],['Contribute to the docs','tools/contributing']]},
];
// Every documented version (0.6.0 and next) has the same topics. Give a version its own list here
// when a guide applies only to newer releases.
export function topicsFor(_version: string) {
 return sharedTopics;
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
