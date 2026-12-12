export default {
  id: 'aeolus', name: 'Aeolus', blurb: 'Suspended platforms drift inside violet-gold storm bands.', palette: { ground:'#243447', path:'#4a627a', water:'#111c2b', accent:'#fde047', sky:'#0a121f' },
  enemies: ['gale-dart', 'cloud-diver', 'tempest-carrier', 'zephyr-sovereign'], hazards: ['jetstream-shear'], orbit: { index:8, distance:0.76, angle:2.5, size:1.15, colour:'#60a5fa' }, unlock: 'outer-relay-jump',
  hazardDefs: { 'jetstream-shear': { name:'Jetstream Shear', initialDelay:20, onUpdate(hazard,dt,api){ hazard.state.timer=(hazard.state.timer||20)-dt;if(hazard.state.timer<=0){hazard.state.timer=20;const tail=!hazard.state.tail;hazard.state.tail=tail;api.emit('hazard:triggered',{name:'Jetstream Shear',message:tail?'Tailwind — air enemies accelerate.':'Crosswind — air enemies slow.'});} } } },
  drawTerrain(ctx,grid,palette,rng){ for(let i=0;i<30;i++){ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(rng.range(0,grid[0].length),rng.range(0,grid.length),rng.range(.08,.25),rng.range(.08,.25));} },
  visual: { motif: 'cloud', terrainProfile: 'storm-platform', decorationDensity: 0.56, atmosphere: '#60a5fa', bands: ['violet storm bands', 'gold cloud belts', 'lightning veils'], anomaly: 'persistent jetstream eye' },
};
