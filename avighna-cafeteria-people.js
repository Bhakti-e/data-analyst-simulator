/* Café scene actors are explicitly anchored by the room layout; no route or order state. */
(() => {
  'use strict';

  const guests = [
    {name: 'Nisha', role: 'Frontend Developer'},
    {name: 'Kabir', role: 'DevOps Engineer'},
    {name: 'Isha', role: 'QA Engineer'},
  ];
  const attendant = {name: 'Sameer', role: 'Café Attendant', shirt: 0x596a4e};
  const angle = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;

  function mount(T, {parent, seats = [], staff = null, active} = {}) {
    const group = new T.Group();
    group.name = 'West Wing Café · People';
    const actors = [];
    const update = dt => {
      if (typeof active === 'function' ? !active() : active === false) return;
      for (const actor of actors) {
        actor.userData.update?.(dt);
      }
    };
    update.group = group;
    update.actors = actors;
    const createActor = window.AvighnaOfficePeople?.createActor;
    if (!parent?.add || !createActor) return update;
    const spots = [];
    function place(point, defaults, seated) {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
      if (spots.some(p => Math.hypot(p.x-point.x,p.z-point.z)<.45)) return;
      spots.push(point);
      const actor = createActor(T, {
        name: typeof point.name === 'string' && point.name.trim() ? point.name : defaults.name,
        role: typeof point.role === 'string' && point.role.trim() ? point.role : defaults.role,
        shirt: Number.isInteger(point.shirt) ? point.shirt : defaults.shirt,
        seated
      });
      actor.position.set(point.x, angle(point.y), point.z);
      actor.rotation.y = angle(point.facing, angle(point.rotationY));
      if (Number.isFinite(point.scale) && point.scale > 0) actor.scale.setScalar(point.scale);
      actor.userData.cafeRole = seated ? 'guest' : 'attendant';
      group.add(actor);
      actors.push(actor);
    }
    place(staff, attendant, false);
    if (Array.isArray(seats)) seats.slice(0,3).forEach((point,i)=>place(point,guests[i],true));
    if (actors.length) parent.add(group);
    return update;
  }

  window.AvighnaCafeteriaPeople = Object.freeze({mount});
})();
