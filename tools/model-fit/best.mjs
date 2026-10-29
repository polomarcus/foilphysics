import {FREE, fit, report} from './unified.mjs';
const names = Object.keys(FREE).filter(k => k !== 'margin');
const r = fit(names, {margin:1.3, a0:4, etaK:2});
console.log(names.map(k => k+' '+(+r.p[k].toPrecision(3))).join(' · ')+'\n'+report(r.p));
