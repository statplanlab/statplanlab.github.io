# STATPLANLAB | Visor local desde RStudio. No publica ni necesita Internet.
# Ejecutar source() de este archivo para abrir; cerrar_statplanlab() para detener.
# Resolve the folder of this sourced file (no hard-coded installation path).
.spl_viewer_home <- local({
  f <- unlist(lapply(sys.frames(), function(e) {
    if(exists("ofile",envir=e,inherits=FALSE)) {
      z <- get("ofile",envir=e,inherits=FALSE)
      if(is.character(z)&&length(z)==1L&&file.exists(z)&&basename(z)=="Visor_Local_StatPlanLab.R")return(z)
    }; NULL
  }),use.names=FALSE)
  if(length(f))dirname(dirname(normalizePath(tail(f,1),winslash="/",mustWork=TRUE))) else ""
})
raiz_statplanlab <- function(){
  es_proyecto <- function(x) nzchar(x)&&file.exists(file.path(x,"dist","index.html"))&&file.exists(file.path(x,"scripts","preview-local.mjs"))
  if(es_proyecto(.spl_viewer_home))return(.spl_viewer_home)
  perfil <- Sys.getenv("USERPROFILE",unset=path.expand("~"))
  p <- Sys.getenv("STATPLANLAB_ROOT",unset=file.path(perfil,"Downloads","StatPlanLab"))
  if(es_proyecto(p))return(normalizePath(p,winslash="/",mustWork=TRUE))
  if(es_proyecto(file.path(p,"StatPlanLab")))return(normalizePath(file.path(p,"StatPlanLab"),winslash="/",mustWork=TRUE))
  stop("No se encontro StatPlanLab. Ejecute source(file.choose()) sobre scripts/Visor_Local_StatPlanLab.R de la carpeta extraida.")
}
cerrar_statplanlab <- function(){
  s<-getOption("statplanlab.local.preview")
  if(is.null(s)){cat("No hay visor registrado en esta sesion de R.\n");return(invisible(FALSE))}
  respuesta<-tryCatch(suppressWarnings(readLines(s$stop,warn=FALSE)),error=function(e)character())
  if(!any(grepl("StatPlanLab stopped.",respuesta,fixed=TRUE))){
    warning("No se pudo confirmar el cierre. Si el servidor ya termino, no hay accion adicional.")
    options(statplanlab.local.preview=NULL)
    return(invisible(FALSE))
  }
  options(statplanlab.local.preview=NULL)
  cat("Visor local cerrado.\n")
  invisible(TRUE)
}
abrir_statplanlab <- function(raiz=raiz_statplanlab(),pagina="inicio"){
  if(!pagina %in% c("inicio","muestra","potencia","efecto","seleccion","epi","lab","guia","informes","acerca"))stop("Pagina no valida.")
  node<-unname(Sys.which("node"));if(!nzchar(node))stop("Node.js no encontrado.")
  p<-if(file.exists(file.path(raiz,"dist","index.html")))raiz else file.path(raiz,"StatPlanLab")
  dist<-normalizePath(file.path(p,"dist"),winslash="/",mustWork=TRUE)
  server<-normalizePath(file.path(p,"scripts","preview-local.mjs"),winslash="/",mustWork=TRUE)
  old<-getOption("statplanlab.local.preview")
  if(!is.null(old)){
    ok<-tryCatch(any(grepl("StatPlanLab",suppressWarnings(readLines(paste0(old$url,"planning6.js"),warn=FALSE)),fixed=TRUE)),error=function(e)FALSE)
    if(ok&&identical(old$dist,dist)){
      url<-paste0(old$url,"#",pagina);cat("Vista local: ",url,"\n",sep="");utils::browseURL(url);return(invisible(url))
    }
    cerrar_statplanlab()
  }
  d<-tempfile("StatPlanLab_Visor_")
  if(!dir.create(d))stop("No se pudo crear directorio temporal.")
  ready<-file.path(d,"ready.txt");log<-file.path(d,"visor.log")
  res<-system2(node,shQuote(c(server,dist,ready)),stdout=log,stderr=log,wait=FALSE,invisible=TRUE)
  if(!identical(as.integer(res),0L))stop("No se pudo iniciar Node. Consulte: ",log)
  for(i in seq_len(150L)){if(file.exists(ready))break;Sys.sleep(.1)}
  if(!file.exists(ready))stop("El visor no inicio. Consulte: ",log)
  z<-readLines(ready,warn=FALSE)
  if(length(z)!=2L||!grepl("^http://127[.]0[.]0[.]1:[0-9]+/$",z[1])||!startsWith(z[2],paste0(z[1],"__stop?token=")))stop("Respuesta de visor no valida.")
  options(statplanlab.local.preview=list(url=z[1],stop=z[2],dist=dist,log=log))
  url<-paste0(z[1],"#",pagina)
  cat("\nSTATPLANLAB | VISTA LOCAL\n",url,"\n",
      "Abre en tu navegador la version instalada. No es una publicacion en internet.\n",
      "Para cambiar de modulo: abrir_statplanlab(pagina='potencia') o pagina='epi'.\n",
      "Para detener el servidor: cerrar_statplanlab(). Se cierra tras 4 horas sin solicitudes.\n",sep="")
  utils::browseURL(url)
  invisible(url)
}
if(!isTRUE(getOption("statplanlab.viewer.no_autostart",FALSE)))abrir_statplanlab()
