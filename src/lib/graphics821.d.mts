export type GraphicsSettings821={trafficDensity:number;brightness:number;chunkRendering:boolean;chunkDistance:'very-short'|'short'|'balanced'|'long'|'very-long';characterDistance:'very-short'|'short'|'balanced'|'long'|'very-long';carDistance:'very-short'|'short'|'balanced'|'long'|'very-long';resolutionScale:'50'|'60'|'70'|'85'|'100'|'125';fpsLimit:0|20|30|45|60|90|120;shadowQuality:'auto'|'off'|'low'|'medium'|'high'|'ultra';antialias:boolean;postProcessing:boolean;bloom:boolean;sunRays:boolean;lensFlare:boolean;particles:boolean;lightHalos:boolean;weatherParticles:boolean;localLights:boolean;showFps:boolean};
export const GRAPHICS_DEFAULTS821:Readonly<GraphicsSettings821>;
export const DISTANCES821:Readonly<Record<GraphicsSettings821['chunkDistance'],number>>;
export const RESOLUTIONS821:Readonly<Record<GraphicsSettings821['resolutionScale'],number>>;
export function sanitizeGraphics821(value:unknown):GraphicsSettings821;
export function readGraphics821():GraphicsSettings821;
export function graphicsPreset821(id:string,current:unknown):null|{quality:'low'|'mid'|'high'|'extreme';shaders:boolean;auto:boolean;settings:GraphicsSettings821};
export function frameDue821(now:number,last:number,fps:number):boolean;
export function shadowSize821(quality:string,option:string):number;
export function createRenderMeter821(canvas:HTMLCanvasElement,scene:string):{record:(now:number,info?:{calls?:number;triangles?:number})=>void};

export function advanceFrame821(now:number,last:number,fps:number):number;
