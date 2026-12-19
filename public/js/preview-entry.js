window.previewFailed=()=>{document.documentElement.classList.remove("gated","preparing");document.querySelector("#ignite").hidden=true}
if(location.protocol==="file:"){
 const fileScript=document.createElement("script");fileScript.src="../js/chakamujica-public-preview.js";fileScript.onerror=window.previewFailed;document.body.append(fileScript)
}else{import("./main.js").catch(window.previewFailed)}
