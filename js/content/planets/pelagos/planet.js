export default {
  id: 'pelagos', name: 'Pelagos', blurb: 'An endless indigo sea dotted with glowing coral atolls and violent tidal surges.', palette: { ground:'#153238', path:'#2e5d63', water:'#091f2c', accent:'#2dd4bf', sky:'#051018' },
  enemies: ['reef-skimmer', 'coral-hulker', 'pearl-raider', 'abyssal-leviathan'], hazards: ['tidal-surge'], orbit: { index:5, distance:0.28, angle:1.1, size:1.02, colour:'#14b8a6' }, unlock: 'outer-relay-jump',
  hazardDefs: { 'tidal-surge': { name:'Tidal Surge', initialDelay:20, onUpdate(hazard,dt,api){ hazard.state.timer=(hazard.state.timer||24)-dt;if(hazard.state.timer<=0){hazard.state.timer=24;for(const e of api.world.enemiesInRadius(0,0,999)){if(e.layer==='ground')e.speed*=1.2;}api.emit('hazard:triggered',{name:'Tidal Surge',message:'Tidal Surge is active — ground enemies accelerate.'});} } } },
  drawTerrain(ctx,grid,palette,rng){ for(let i=0;i<30;i++){ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(rng.range(0,grid[0].length),rng.range(0,grid.length),rng.range(.08,.25),rng.range(.08,.25));} },
  visual: { motif: 'reef', terrainProfile: 'tidal-coral', decorationDensity: 0.66, atmosphere: '#2dd4bf', bands: ['ocean glints', 'reef belts', 'storm cloud veils'], anomaly: 'abyssal leviathan trace' },
};
