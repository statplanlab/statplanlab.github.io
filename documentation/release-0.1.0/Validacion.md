# Validación / Validation

Excel 16.0: 229/229 scenarios, zero discrepancies. / 229/229 escenarios, cero discrepancias.
Excel–R maximum absolute error: 4.092726e-12
Excel–StatPlanLab maximum absolute error: 1.023182e-12
XLSX: six sheets checked in Spanish and English. / Seis hojas verificadas en español e inglés.
Evidence: Etapa 08.12 v4, 2026-12-21.
Prior regression and external comparisons are not rerun here. / No se repiten regresiones ni comparaciones externas.
Results apply only to evaluated cases; no institutional certification. / Resultados limitados a casos evaluados; no constituyen certificación institucional.

## Etapas 10.11–10.12: accesibilidad y regresión
- Regresión local en navegador real: 84/84, sin fallos (10.11).
- Lighthouse en el módulo de tamaño muestral: 100/100 en español y 100/100 en inglés, observados por el revisor el 21 de diciembre de 2026.
- Navegación por Tab confirmada; contraste mínimo calculado 8.154:1 en los selectores evaluados.
- Prueba manual dirigida de nuevos elementos: confirmada por el revisor.
- Motor y módulos numéricos intactos. Validaciones R/SciPy/Excel y comparaciones externas históricas conservadas, no reejecutadas aquí.
- Estas evidencias no constituyen una declaración de conformidad WCAG de todos los módulos ni certificación estadística universal.

## Stage 10.12 / Scope
Local browser regression 84/84; Lighthouse 100/100 in Spanish and English for the sample-size page. Tab navigation verified by the reviewer. Results are limited to the assessed cases. No universal WCAG or statistical certification.

## Etapa 11 v2 | Prueba local de la raíz del sitio de organización
84/84 controles en un navegador real, sirviendo los archivos de docs/ exactamente en la raíz / y manteniendo los módulos numéricos intactos.
Se ejecutaron las suites JS de motor, densidades y guías/informes. No se repitieron aquí todos los contrastes de R, SciPy y Excel.
La prueba local en raíz no sustituye verificar el sitio HTTPS real después del despliegue.
Stage 11: 84/84 browser checks on the exact Pages assets served locally at the organization site root. No public deployment was made.
