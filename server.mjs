import { pathToFileURL } from 'node:url';
import { runServer } from './server/app.mjs';
export { createGameServer } from './server/app.mjs';
export { VERSION } from './server/config.mjs';
export { networkAddresses } from './server/lan-discovery.mjs';

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 runServer(false).catch(error=>{console.error(error.message);process.exitCode=1;});
}
