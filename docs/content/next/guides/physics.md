---
title: "Physics engine and UI motion"
description: "Rigid-body dynamics, CCD, joints, XPBD cloth and soft bodies, CPU SIMD and wgpu GPU compute particles, analytical UI springs, live visual-tree physics, and compositor simulations with ferroui-physics."
---

`ferroui-physics` is a standalone, hardware-accelerated 2D physics and interactive UI motion crate. It serves both full simulation workloads — rigid bodies, swept Continuous Collision Detection (CCD), joints, XPBD cloth and soft bodies, radial fracturing, deterministic rollback, and `wgpu` GPU compute particles — and tactile user-interface motion through closed-form analytical springs, rubber-band inertia scrollers, zero-layout-thrash visual-tree bindings, and native `Compositor` simulation integration.

Like other optional libraries in FerroUI, `ferroui-physics` is pay-for-use: applications that do not depend on it link none of its code, and the crate itself builds without UI or GPU dependencies when only the core simulation engine is needed.

## Enable `ferroui-physics`

Add `ferroui-physics` with the feature set your application uses:

```toml
[dependencies]
# Core 2D physics, UI analytical springs, and CPU SIMD kernels (`simd` is enabled by default).
ferroui-physics = "=0.7.0-preview.1"

# Add `ferroui` for live Visual/Logical tree bindings and Compositor simulation integration,
# and `gpu` for wgpu compute shaders (Metal, Vulkan, DX12, WebGPU).
ferroui-physics = { version = "=0.7.0-preview.1", features = ["ferroui", "gpu"] }
```

| Feature | Default | What it enables |
| --- | --- | --- |
| `simd` | Yes | Architecture-native ARM64 NEON, x86-64 AVX2/SSE2, and scalar fallback SoA kernels for velocity integration and force fields |
| `gpu` | No | `wgpu` compute shaders (`GpuPhysicsContext`, `GpuParticleSolver`, `GpuRigidBatchIntegrator`) on Metal, Vulkan, DX12, and browser WebGPU (`wasm32-unknown-unknown`) |
| `ferroui` | No | Zero-layout-thrash UI bridge (`VisualPhysicsHost`, `VisualSpringDriver`, `DraggableVisual`, `start_ui_physics_timer`) and native `Compositor` integration (`CompositorPhysicsSimulation`, `CompositorPhysicsController`, GPU shader effects) |

## Rigid-body worlds, shapes, and queries

`PhysicsWorld` steps rigid bodies with a substepped Sequential Impulse / Soft-Step solver, warm-starting, Coulomb friction, positional stabilization, and automatic contact/joint island sleeping with wake propagation. `BodyHandle` and `JointHandle` are generational: removing a body or calling `PhysicsWorld::clear()` advances slot generations so stale handles never alias replacement bodies.

```rust
use ferroui_physics::prelude::*;

let mut world = PhysicsWorld::new(Vec2::new(0.0, 9.81));
world.add_body(
    BodyBuilder::static_body(Shape2D::rect(20.0, 1.0))
        .position((0.0, 10.0)),
);

let ball = world.add_body(
    BodyBuilder::dynamic(Shape2D::circle(0.5))
        .position((0.0, 0.0))
        .material(PhysicsMaterial::rubber()),
);

let stats = world.step(1.0 / 60.0);
let pose = world.body(ball).unwrap().position;
```

### Shapes, materials, and mass centers

- **Shapes (`Shape2D`):** `Circle`, `Box` (oriented bounding box), `Capsule`, `ConvexPolygon` (monotone-chain hull up to `MAX_CONVEX_POLYGON_VERTICES = 256` vertices), and `Segment`.
- **Materials and filtering:** `PhysicsMaterial` configures restitution, friction, density, and `CombineMode` (`GeometricMean`, `Average`, `Min`, `Max`, `Multiply`). `CollisionFilter` supplies 32-bit membership/mask layers and collision groups.
- **Centers of mass:** `RigidBody::position` is the world-space local origin, `local_center_of_mass` holds the shape-space centroid, and `world_center_of_mass()` returns its world location. Linear velocity, point impulses, joint Jacobians, CCD, interpolation, and fracturing operate about the mass center. After editing a body's shape, call `recompute_mass_properties()` to preserve its instantaneous rigid velocity field.

### Broadphase, narrowphase, CCD, and spatial queries

- **Acceleration structures:** SAH Dynamic AABB Tree (`DynamicBvh`) with velocity-predicted fat AABBs and AVL rotations, plus `SpatialHashGrid` for uniform neighborhood queries. Mutable queries synchronize the BVH after direct `body_mut()` edits; call `world.synchronize_queries()` before issuing a large immutable query batch.
- **Analytic contacts and swept CCD:** Analytic manifolds, SAT + Sutherland-Hodgman 2-point face clipping with persistent `FeatureId`s, GJK/EPA general convex fallback, and relative-motion bullet CCD (`bullet(true)`). `shape_distance()` returns closest surface witnesses; `swept_contact_motion()` accepts `ShapeSweep` with unwrapped angular displacement and returns a `SweepHit` whose `SweepStatus` distinguishes a proven `Impact` from a `ConservativeLimit`.
- **Shared query selection and zero-allocation streams:** `QueryFilter` applies consistent static/kinematic/dynamic, sensor/solid, layer/group, and generational `excluding(handle)` / `excluding_bodies(&handles)` rules across `raycast`, `raycast_all`, `point_query`, `aabb_query`, `overlap_query`, `shape_cast_filtered`, and `closest_point_filtered`. The `*_into` variants reuse caller-owned buffers and `*_visit` variants stream hits without allocating result vectors.

```rust
use ferroui_physics::prelude::*;

let mut world = PhysicsWorld::new(Vec2::ZERO);
let actor = world.add_body(BodyBuilder::dynamic(Shape2D::circle(0.4)));
let filter = QueryFilter::SOLIDS.excluding(actor);

let mut hits = Vec::with_capacity(32);
world.raycast_all_into(Ray2::new(Vec2::ZERO, Vec2::X), 100.0, filter, &mut hits);

let mut triggers = Vec::with_capacity(16);
world.overlap_query_into(
    &Shape2D::circle(2.0),
    Transform2D::IDENTITY,
    QueryFilter::ALL.sensors_only(),
    &mut triggers,
);
```

### Joints, islands, and reaction diagnostics

`ferroui-physics` provides eight constraint kinds (`JointKind`): `Distance`, `Spring`, `Revolute` (limits and motor), `Prismatic` (limits and motor), `Weld`, `Wheel` (suspension and drive motor), `Rope`, and `Target` (pointer drag). Every joint supports `with_break_force()` and `with_break_torque()`, checked after the substep's complete velocity iteration loop, and exposes `reaction_force(inverse_substep_dt)`, `reaction_torque(inverse_substep_dt)`, and `last_solve_dt()`.

Non-sensor contacts and unbroken joints group dynamic bodies into islands: waking one member wakes its constrained neighbors before solving, while static and kinematic anchors keep unrelated islands independent.

## Soft bodies, character controller, fracturing, and rollback

- **XPBD cloth and soft bodies (`softbody`):** `ClothMesh` provides structural, shear, and bending distance constraints with segment-intersecting tear brushes, collision disks, and wind gusts. `SoftBody2D` simulates pressure-inflated, area-preserving meshes with translated `f64` area accumulation.
- **Character controller (`controller`):** `CharacterController2D` performs swept `shape_cast` move-and-slide with slope limits, coyote time, jump buffering, dynamic box pushing, and opt-in `step_height` and `ground_snap_distance`. `CharacterMoveResult` reports `stepped_up`, `snapped_to_ground`, and `motion_limited`.
- **Radial convex fracturing (`fracture`):** `fracture_body(&mut world, body, impact_point, blast)` splits dynamic boxes and convex polygons into radial shards while conserving mass, material flags, pending forces, and the rigid velocity field.
- **Deterministic rollback and origin shifting (`snapshot`):** `WorldSnapshot::capture(&world, tick)` and `WorldHistory::new(capacity)` record full body/joint/contact/warm-start state for exact rewind and timeline scrubbing. For large worlds, `world.shift_origin(offset)` and `history.shift_origin(&mut world, offset)` rebase world coordinates without waking bodies, changing handles, or losing warm-start impulses.

```rust
use ferroui_physics::prelude::*;

let mut world = PhysicsWorld::default();
let target = world.add_body(BodyBuilder::dynamic(Shape2D::rect(2.0, 2.0)));
let before = WorldSnapshot::capture(&world, 0);

let shards = fracture_body(&mut world, target, Vec2::ZERO, 3.0);
before.restore(&mut world);
assert!(world.body(target).is_some());
assert!(shards.iter().all(|h| world.body(*h).is_none()));
```

## CPU SIMD and hardware GPU compute

CPU kernels (`simd`) automatically select ARM64 NEON, x86-64 AVX2/SSE2, or portable scalar paths over Structure-of-Arrays buffers (`SimdBackend`). `ParticleSystem` shares its `#[repr(C)]` `GpuParticle`, `ParticleConfig`, and `ParticleObstacle` layouts with the optional `gpu` module.

With the `gpu` feature enabled, `GpuParticleSolver` executes a 3-pass WGSL atomic spatial-hash solver (`clear_grid`, `integrate_and_hash`, `resolve_collisions`) and `GpuRigidBatchIntegrator` integrates rigid body batches and AABBs on `wgpu`:

- **Native hosts:** support both synchronous construction/readback (`try_new`, `step_and_readback`, `readback_particles`) and GPU-resident execution (`step_gpu`, `particle_buffer()`, `body_buffer()`).
- **Browser WebGPU hosts (`wasm32-unknown-unknown`):** use asynchronous construction (`try_new_async`) and either GPU-resident buffer binding or nonblocking readback snapshots (`request_readback_particles` / `poll_readback_particles` returning `GpuReadbackStatus::{Idle, Pending, Ready { count }, Failed(err)}`). Constructors return `None` when no compatible adapter is present so applications can fall back to the CPU solver.

```rust
use ferroui_physics::prelude::*;

fn collect_snapshot(gpu: &mut GpuParticleSolver, output: &mut Vec<GpuParticle>) {
    match gpu.poll_readback_particles(output) {
        GpuReadbackStatus::Idle => {
            gpu.request_readback_particles();
        }
        GpuReadbackStatus::Pending => {} // Yield to the event loop; do not spin.
        GpuReadbackStatus::Ready { count } => assert_eq!(output.len(), count),
        GpuReadbackStatus::Failed(err) => eprintln!("GPU readback failed: {err}"),
    }
}
```

## Analytical UI springs and inertia scrollers

The `ui` module requires no `ferroui` or `gpu` feature and computes exact closed-form analytical harmonic spring solutions in `f64` precision, remaining unconditionally stable for any timestep including near-critical and heavily overdamped parameters:

- `Spring1D`, `Spring2D`, `Spring3D`, `SpringChain`, and `LayoutSpringGroup` with `SpringConfig` presets (`snappy`, `bouncy`, `gentle`, `wobbly`, `critically_damped`, or `from_response_damping`).
- `InertiaScroller` with analytical exponential-decay free motion (frame-rate independent travel distance), rubber-band overscroll resistance, bounce-back, magnetic detents, `animate_to`, and `jump_to`.
- `MagneticSnap`, `GestureTracker` (velocity estimation with duplicate/backward timestamp guards), and `DraggableCard`.

```rust
use ferroui_physics::ui::{InertiaScroller, Spring2D, SpringConfig};
use ferroui_physics::Vec2;

let mut card = Spring2D::new(Vec2::ZERO, SpringConfig::bouncy());
card.set_target(Vec2::new(240.0, 120.0));
let next_pos = card.step(1.0 / 60.0);

let mut scroller = InertiaScroller::new(0.0, 1200.0, 400.0);
scroller.begin_drag();
scroller.drag_by(-60.0);
scroller.end_drag(0.0);
```

## Live FerroUI visual-tree integration

Enable the `ferroui` feature to animate live FerroUI controls while preserving their visual/logical identity, text editing, keyboard focus, accessibility, and routed hit testing. The bridge writes persistent render transforms through `FerroObject::set_current_value` (never replacing data bindings or style sources) and restores the live underlying source on detach via [`FerroObject::restore_current_value`]({{BASE}}/concepts/properties/#value-precedence).

### Rooted visual hosts and authoritative selection

- **`VisualPhysicsHost::with_root(&root, pixels_per_meter)`** simulates controls across different parents in one shared DIP coordinate space, mapping invertible parent affine transforms and preserving the control's pre-existing transform and origin.
- **`VisualPhysicsHost::new(pixels_per_meter)`** handles sibling controls sharing one parent.
- **Collection reconciliation:** call `sync_visuals`, `sync_visual_children`, `sync_logical_children`, or `sync_logical_subtree` when collection membership changes. Surviving controls retain their body handles and velocities; removed controls release their bodies, joints, and transforms immediately even if held alive by an undo stack or recycling pool.
- **Presentation springs and dockable tools:** `VisualSpringDriver` drives independent presentation/reflow offsets, and `DraggableVisual` adds parent-space pointer dragging with gesture throw, magnetic snapping, and `cancel_drag` on Escape or capture loss.

```rust
use ferroui_base::{Ref, StyledElement, Visual};
use ferroui_physics::prelude::*;

fn create_dispatch_host(
    coordinate_root: &Ref<Visual>,
    logical_root: &StyledElement,
) -> VisualPhysicsHost {
    let mut host = VisualPhysicsHost::with_root(coordinate_root, 64.0);
    host.sync_logical_subtree(
        logical_root,
        &|el| el.name().is_some_and(|name| name.starts_with("DispatchRow")),
        VisualBodyOptions {
            fixed_rotation: true,
            ..VisualBodyOptions::elastic_card(6.0, 0.95)
        },
    );
    host
}
```

When driving physics from a `DispatcherTimer`, retain the returned `Subscription` (or use `start_ui_physics_timer`, which ties stepping to frame callbacks) and release it on component unload so idle or removed pages consume zero timer ticks.

## Compositor simulation and GPU shader effects

`CompositorPhysicsSimulation` implements `ferroui-base`'s domain-agnostic [`ICompositionSimulation`]({{BASE}}/concepts/compositor/#composition-simulations-and-property-leases) contract, stepping directly on the compositor's frame clock with zero layout passes and automatic idle sleep when bodies settle:

- Attach with `CompositorPhysicsController::attach_to_compositor(&compositor, ...)` to obtain a RAII `CompositionSimulationHandle` (dropping the handle unregisters the simulation and releases all `SimulationVisualLease` property overrides) and a cloneable `CompositorPhysicsController`.
- Bind visuals with `bind_visual` (returns a stable ID and retains the target weakly), update reflowed arena geometry with `update_visual_layout`, cancel gestures cleanly with `cancel_drag`, and release with `unbind_visual` or `rebind_visual`.
- Pair motion with built-in physics-driven GPU shader effects (`PhysicsKineticGlassEffect`, `PhysicsImpactRippleEffect`, `PhysicsEnergyFieldEffect`), compiled to Metal MSL, WGSL, SkSL, and CPU reference paths.

## Samples, workbench, and benchmarks

| Entry point | Command | What it demonstrates |
| --- | --- | --- |
| Headless engine workbench | `cargo run -p ferroui-physics --example physics-engine-workbench` | Relative-motion CCD, replay, offset-COM rotor, filtered queries, island sleeping, and origin-rebased history without GUI or GPU |
| Fluent Motion Studio | `cargo run --profile fast-release -p physics-sandbox` | Live WinUI 3 interactive workflows (dispatch queue, notifications, dockable inspector), composition simulation board, parametric and data node graphs, and eight physics scenes |
| Flux Relay (standalone game) | `cargo run --profile fast-release -p flux-relay` | Six-room magnetic physics puzzle campaign built entirely from stock WinUI-themed FerroUI controls with a UI-independent physics model (`cargo test -p flux-relay --no-default-features --lib`) |
| Allocation & throughput benches | `cargo bench -p ferroui-physics --profile fast-release --bench physics-step-throughput` | Warmed zero-allocation checks (`physics-step-allocations`), rigid/particle/query throughput, and visual-bridge integration (`physics-visual-integration`) |

## C ABI support

`ferroui-physics` is also exposed as an opt-in, pay-for-use area (`physics`) in `ferroui-capi-frameworks` (`include/ferroui_physics.h`), adding zero overhead to C ABI applications that do not enable it. See [the C ABI]({{BASE}}/interop/c-abi/).

## Public APIs

- [`ferroui-physics`]({{BASE}}/api/ferroui-physics/) — crate reference, `PhysicsWorld`, `BodyBuilder`, `Shape2D`, `QueryFilter`, `WorldHistory`, `GpuParticleSolver`, `VisualPhysicsHost`, and `CompositorPhysicsSimulation`.
- [Rendering and the compositor]({{BASE}}/concepts/compositor/#composition-simulations-and-property-leases) — `ICompositionSimulation`, `SimulationVisualLease`, `SimulationVisualPatch`, and `HarmonicWaveSimulation`.
- [Node graph engine and editor]({{BASE}}/catalog/nodegraph/) — optional parametric physics graph components (`ferroui-nodegraph` with `physics` feature).
- [Animations, transitions, and visual states]({{BASE}}/theming/animations/) — choosing between property transitions, storyboards, composition animations, and physics simulations.
- Full engineering reference in the repository: [physics.md](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/docs/physics.md), [Motion Studio README](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/PhysicsSandbox/README.md), and [Flux Relay README](https://github.com/wieslawsoltes/FerroUI/blob/{{COMMIT}}/samples/FluxRelay/README.md).
