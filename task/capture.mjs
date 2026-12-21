import {experiment,modes} from './experiment.mjs'
import {writeFileSync} from 'node:fs'
writeFileSync(new URL('./frames.js',import.meta.url),'const examples='+JSON.stringify(modes.map(experiment),null,2)+'\n')
