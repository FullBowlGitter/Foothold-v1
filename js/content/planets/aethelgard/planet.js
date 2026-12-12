export default {
  id: 'aethelgard', name: 'Aethelgard', blurb: 'An obsidian-and-gold Dyson fragment where hard-light geometry rewrites war.', palette: { ground:'#14131c', path:'#2e2b42', water:'#09080f', accent:'#f43f5e', sky:'#05050a' },
  enemies: ['hardlight-sentinel', 'null-weaver', 'conduit-golem', 'the-architect'], hazards: ['polarity-shift'], orbit: { index:9, distance:0.92, angle:-0.4, size:1.08, colour:'#f43f5e' }, unlock: 'outer-relay-jump',
  hazardDefs: { 'polarity-shift': { name:'Polarity Shift', initialDelay:20, onUpdate(hazard,dt,api){ hazard.state.timer=(hazard.state.timer||22)-dt;if(hazard.state.timer<=0){hazard.state.timer=22;hazard.state.phase=((hazard.state.phase||0)+1)%3;const mods=[{kinetic:1.25,explosive:1.25,energy:.8,cryo:.8},{thermal:1.25,toxic:1.25,kinetic:.8,explosive:.8},{energy:1.25,cryo:1.25,thermal:.8,toxic:.8}];for(const [type,mult] of Object.entries(mods[hazard.state.phase]))api.setGlobalDamageMod(type,mult,22);api.emit('hazard:triggered',{name:'Polarity Shift',message:'Harmonic damage modifiers have shifted.'});} } } },
  drawTerrain(ctx,grid,palette,rng){ for(let i=0;i<30;i++){ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(rng.range(0,grid[0].length),rng.range(0,grid.length),rng.range(.08,.25),rng.range(.08,.25));} },
  visual: { motif: 'crystal', terrainProfile: 'hardlight-geometry', decorationDensity: 0.52 },
};
