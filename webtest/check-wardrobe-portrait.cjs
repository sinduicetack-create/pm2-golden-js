'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const rows=require('../rng/wardrobe-portrait-oracle.json')
if(!process.argv[2])throw Error('Read-only original PM1+2 ISO path required')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1000,height:960}})
  const errors=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await page.evaluate(()=>{
   const i=document.createElement('input')
   i.id='matrix-input';i.type='file';document.body.append(i)
  })
  await page.locator('#matrix-input').setInputFiles(path.resolve(process.argv[2]))
  const perAge=await page.evaluate(async ({rows,gallery})=>{
   const disc=await DiscMedia.openGoldenISO(document.querySelector('#matrix-input').files[0])
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
   let renderCount=0,noDressCount=0
   function hash(pic){
    canvas.width=pic.width;canvas.height=pic.height
    ctx.putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0)
    const {data}=ctx.getImageData(0,0,pic.width,pic.height)
    let covered=0,sum=1
    for(let i=0;i<data.length;i+=4) {
     if(data[i+3])covered++
     sum=(Math.imul(sum,31)+data[i]+3*data[i+1]+5*data[i+2]+data[i+3])|0
    }
    if(covered<100||covered>=pic.width*pic.height)throw Error('standing canvas was blank or lost transparency')
    return [pic.width,pic.height,sum].join(':')
   }
   const shapes=[]
   const display=document.createElement('div')
   if(gallery){
    display.style.cssText='display:grid;grid-template-columns:repeat(6,1fr);gap:8px;background:#ebe1cb;padding:10px'
    display.id='portrait-matrix'
    document.body.prepend(display)
   }
   for(const row of rows){
    const ordinary=[]
    for(const [index,form] of ['medium','slim','heavy'].entries()){
     const expected=row.forms[index===2?1:0].outfits
     for(const [id,stem] of Object.entries(expected)){
      const pic=await disc.portraitArt(+id,row.age,form)
      if(!pic)throw Error('Missing standing layers '+[row.age,form,id].join(':'))
      if(!stem)noDressCount++
      if(pic){const value=hash(pic);if(id==='43'){
       ordinary.push(value)
       if(gallery){
        const tile=document.createElement('div'),preview=document.createElement('canvas')
        preview.width=canvas.width;preview.height=canvas.height
        preview.style.cssText='height:130px;width:100%;object-fit:contain;image-rendering:pixelated;display:block'
        preview.getContext('2d').drawImage(canvas,0,0)
        tile.append(preview, row.age+' '+form);display.append(tile)
       }
      }renderCount++}
     }
    }
    shapes.push(ordinary)
   }
   return {shapes,renderCount,noDressCount}
  },{rows,gallery:!!process.argv[3]})
  for(const [normal,slim,heavy] of perAge.shapes){assert.equal(normal,slim);assert.notEqual(normal,heavy)}
  assert.equal(new Set(perAge.shapes.map(x=>x[0])).size,8)
  assert.equal(perAge.renderCount,8*3*11)
  assert.equal(perAge.noDressCount,96)
  assert.deepEqual(errors,[])
  if(process.argv[3])await page.locator('#portrait-matrix').screenshot({path:process.argv[3]})
  console.log(JSON.stringify(perAge))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
