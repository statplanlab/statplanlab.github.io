# StatPlanLab 0.1.0 — Manual de usuario

Versión 0.1.0; prototipo experimental no certificado.

## Inicio
Ejecute `scripts/Visor_Local_StatPlanLab.R` en RStudio. En el navegador local seleccione el idioma y el objetivo del análisis. Introduzca los parámetros, revise los supuestos y exporte el resultado cuando corresponda.

## Planificación
Para estimar una media o proporción, defina población, confianza, precisión, variabilidad, efecto de diseño y respuesta esperada según el procedimiento. Para potencia, especifique hipótesis, efecto, alfa, diseño y tamaño o potencia objetivo. Compruebe si el tamaño corresponde a cada grupo o al total.

## Muestreo y resultados
Use un marco de datos con unidades identificables. Revise duplicados, valores faltantes y elegibilidad antes de seleccionar. Conserve la semilla y el informe de auditoría. Compruebe la correspondencia entre muestra y marco al exportar XLSX.

## Límites
Los cálculos no sustituyen la justificación del diseño. No se ofrece potencia binomial exacta, Welch, varianza por conglomerados ni IA generativa según las notas de la candidata. No se estima varianza sistemática con un solo arranque. Consulte Métodos_ES.md (archivo Metodos_ES.md).

## Ejecución portable
Extraiga el ZIP completo y seleccione scripts/Visor_Local_StatPlanLab.R mediante source(file.choose(), encoding = "UTF-8"). Requiere Node.js 20 o superior. No abra index.html mediante file:// porque utiliza módulos JavaScript.
