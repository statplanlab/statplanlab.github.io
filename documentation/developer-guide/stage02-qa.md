# StatPlanLab · Etapa 02 · QA e interoperabilidad / QA and interoperability

## Reejecución local / Local rerun

- Requisitos: R base, Node.js 20+ y navegador Chrome, Edge o Chromium actualizado.
- `node tests/browser/stage02-runner.mjs <carpeta-evidencia>`: ejecuta un servidor
  temporal restringido a 127.0.0.1, lanza un perfil temporal del navegador, carga
  solo archivos sintéticos y registra los resultados. Puede proporcionarse la
  ruta del ejecutable con la variable `STATPLANLAB_BROWSER` (sin comillas internas).
- `node validation/reference-cases/stage02-benchmark.mjs <carpeta-evidencia>`:
  vuelve a cotejar el motor local con datos de referencia **ya observados**,
  no solicita cálculos en sitios remotos.
- El archivo XLSX extraído en QA se genera desde el botón real interceptando su
  Blob (no se prueba la interfaz del gestor de descargas del navegador).
  Se comprueban los datos de las hojas y además se inspeccionan ZIP/XML
  independientemente en R. La apertura manual en Excel sigue pendiente.
- `stage02-shared.xlsx` se generó con XlsxWriter y `stage02-inline.xlsx` con
  openpyxl; se incluyen como archivos binarios ficticios reproducibles para QA.
  No contienen datos personales, macros, vínculos a fuentes externas ni datos
  derivados de usuarios. El segundo contiene deliberadamente una fórmula sin
  valor almacenado, una prueba de importación, no de cálculo.

## Referentes / Benchmarks

Registro observado en navegador, 20 de diciembre de 2026 (hora de Chile):

* SurveyMonkey: https://www.surveymonkey.com/learn/research-and-analysis/sample-size-calculator/
  — N=500, 1.000, 10.000 y 100.000; 95% de confianza; márgenes respectivamente
  5%, 3%, 5% y 5%; resultados 218, 517, 370 y 383. Supuesto conservador p=.5.
* OpenEpi v3 SSPropor: https://www.openepi.com/SampleSize/SSPropor.htm
  — N=10.000, p=.5, margen=.05, DEFF=1; niveles 80/90/95/97/99/99,9/99,99%;
  resultados 162/264/370/450/623/978/1316. StatPlanLab coincide salvo 99,99%
  (1315); se registra diferencia, sin atribución causal comprobada.
* OpenEpi v3 TwobyTwo: https://www.openepi.com/TwobyTwo/TwobyTwo.htm
  — a=40, b=60, c=20, d=80, IC 95%; RR=2, OR crudo=2,667, diferencia de
  riesgos=.20. Los IC de razones homólogos se comparan a la precisión
  mostrada. Los otros IC difieren por método y se registran como diagnóstico.
* G*Power: ejemplo publicado en https://pmc.ncbi.nlm.nih.gov/articles/PMC8441096/
  — t bilateral, grupos independientes, d=.5, alfa=.05, potencia=.8, asignación
  1:1; 64 por grupo. No se ha ejecutado directamente la aplicación G*Power.

The local audit checks observed numerical cases and records differences in
method and precision; it is not a general equivalence claim. The remaining
manual benchmarks are recorded in `comparaciones_pendientes.csv`.
No personal data leave the browser during normal application use.
