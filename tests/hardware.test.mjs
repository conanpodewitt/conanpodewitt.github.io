import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Mirror the site's import map so the geometry tests use the shipped Three.js.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "three") {
      return { url: new URL("../static/vendor/three/three.module.js", import.meta.url).href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const hardware = await import("../src/hardware.js");
const { experience } = await import("../src/resumeContent.js");

test("each illustrated role resolves to an animated model", () => {
  for (const role of experience.flatMap(job => job.roles).filter(role => role.model)) {
    const model = hardware[role.model]();
    model.animate(0);
    model.animate(1);
    assert.ok(model.group.children.length);
  }
});

test("the four Pioneer wheels roll toward its scanner end", () => {
  const robot = hardware.pioneer();
  const wheels = robot.group.children.filter(part => part.name === "Drive wheel");
  assert.equal(wheels.length, 4);
  robot.animate(0);
  robot.animate(.5);
  for (const wheel of wheels) assert.ok(wheel.rotation.z > 0);
});

test("both tape hubs advance together along the underslung tape path", () => {
  const cabinet = hardware.mainframe();
  const reels = cabinet.group.children.filter(part => part.name === "Tape reel");
  assert.equal(reels.length, 2);
  cabinet.animate(1);
  assert.ok(reels[0].rotation.z > 0);
  assert.equal(reels[0].rotation.z, reels[1].rotation.z);
});

test("study and contact animate their respective objects", () => {
  for (const build of [hardware.book, hardware.telephone]) {
    const model = build();
    const pose = () => {
      const rotations = [];
      model.group.traverse(part => rotations.push(...part.rotation.toArray()));
      return rotations;
    };
    model.animate(0);
    const start = pose();
    model.animate(1);
    assert.notDeepEqual(pose(), start);
  }
});

test("every skill group points to an existing work or portfolio entry", async () => {
  const { skills, projects } = await import("../src/resumeContent.js");
  const roles = experience.flatMap(job => job.roles);
  for (const group of skills) {
    if (group.app === "work") {
      assert.ok(roles.some(role => role.model && group.entry === "role-" + role.model));
    } else {
      assert.equal(group.app, "projects");
      assert.ok(projects.some(project => project.id === group.entry));
    }
  }
});

test("the computing model advances the highlighted output cell", () => {
  const { group, animate } = hardware.matrices();
  animate(0);
  const start = group.children.map(mesh => mesh.material);
  animate(1);
  assert.ok(group.children.some((mesh, i) => mesh.material !== start[i]));
});
