import {planAwareness} from './awareness-iv.js';
self.onmessage=({data})=>{try{self.postMessage({plan:planAwareness(data.map,data.request)});}catch(error){self.postMessage({error:error.message});}};
