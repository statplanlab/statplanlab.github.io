# Métodos, supuestos y límites | StatPlanLab 0.1.0

Cotejo de fórmulas con el código de la candidata 10.10; huellas numéricas conservadas. Las pruebas indicadas son trazabilidad histórica, no certificación ni revisión de todos los casos posibles.

## Tamaño muestral normal
Code: engine.js:49–55 sampleSize

`z=Phi^-1((1+C)/2); n0=z² V/e²; A=n0*DEFF; nc=A/(1+(A-1)/N); n=max(1,ceil(nc)); invitados=ceil(n/response).`

V=p(1-p) o sigma²; margen absoluto; DEFF>=1; N entero. Sin N, nc=A. Factibilidad invitados<=N; no sustituye diseño complejo.

Tests / Pruebas: engine.test.js; 229 Excel/R (histórico, no todos los métodos)
References / Referencias: S1; S2

## Potencia normal y t
Code: engine.js:58–59,197–225; planning5.js:22–41,43–53

`delta=abs(d)*sqrt(n/2) independiente; sqrt(n) una muestra/pares; desigual ne=1/(1/n1+1/n2), df=n1+n2-2; normal: Phi(delta-z)+I(2 colas)Phi(-delta-z); t: colas no centrales.`

n por grupo o número de pares; unilateral dirección anticipada. t independiente supone varianza común; n mínimo entero por búsqueda, no Welch.

Tests / Pruebas: engine.test.js; stage03-numeric; stage05-numeric; 288 mínimos t históricos
References / Referencias: S3; S4

## Proporciones h de Cohen
Code: engine.js:276–300 advancedEffect/powerAdvanced/requiredNAdvanced; planning5.js:22–41

`h=2(asin(sqrt(p1))-asin(sqrt(p2))); delta=abs(h)*sqrt(n/2) o sqrt(ne).`

Proporciones interiores, grupos independientes; aproximación normal con transformación angular. No prueba binomial exacta.

Tests / Pruebas: engine.test.js; stage05-numeric
References / Referencias: S4; S5

## Correlación Fisher z
Code: engine.js:276–300

`delta=abs(atanh(rho))*sqrt(n-3).`

Pearson H0=0, n>=4, |rho|<1; aproximación normal bajo condiciones bivariadas.

Tests / Pruebas: engine.test.js; regresión histórica 01
References / Referencias: S4; S5

## ANOVA equilibrado
Code: planning3.js:48–63,70–105

`lambda=N*f²; df1=k-1; df2=N-k; cola superior F no central.`

N total múltiplo de k; al menos 2 por grupo; independencia, normalidad de errores y varianza común. lambda<=10000.

Tests / Pruebas: stage03-numeric; R vs JS 195 en modelos 03
References / Referencias: S4; S6

## Regresión de diseño fijo
Code: planning3.js:70–112

`lambda=N*f² (entrada ya f²); df1=predictores contrastados; df2=N-predictores totales-1.`

f²=(R² completo-R² reducido)/(1-R² completo); convención de no centralidad de planificación con diseño fijo; no modelos ajustados de epidemiología.

Tests / Pruebas: stage03-numeric
References / Referencias: S6; S7

## Chi-cuadrado
Code: planning3.js:48–49,70–105

`lambda=N*w²; cuantil central y cola no central.`

Prueba asintótica, frecuencias esperadas adecuadas, df especificado; no exacta.

Tests / Pruebas: stage03-numeric; contraste G*Power comunicado por revisor
References / Referencias: S4; S8

## Potencia epidemiológica
Code: planning3.js:64–88; planning5.js:12–41

`p1=p0*RR (cohorte) o p0*OR/(1-p0+p0*OR); pbar=(n1*p1+n2*p0)/(n1+n2); s0²=pbar(1-pbar)*(1/n1+1/n2); s1²=p1(1-p1)/n1+p0(1-p0)/n2; potencia=Phi((d-z*s0)/s1)+Phi((-d-z*s0)/s1), d=abs(p1-p0).`

Casos-controles: p0 exposición de controles. Bilateral; varianza combinada bajo H0 y separada bajo H1. Aproximación por grupos independientes, sin ajuste de confusión.

Tests / Pruebas: stage03-numeric; stage05-numeric
References / Referencias: S9 (método relacionado; no equivalencia exacta con R por asignación desigual)

## Inferencia 2×2
Code: engine.js:227–274; analysis4.js:7–51

`OR=ad/bc; RR=p1/p0; SElogOR=sqrt(1/a+1/b+1/c+1/d); SElogRR=sqrt(1/a-1/(a+b)+1/c-1/(c+d)); Wilson; Newcombe (combina límites Wilson); Pearson, Yates, |phi|; Fisher por orden de probabilidad hipergeométrica; OR condicional e IC por inversión.`

RR/razón de prevalencia solo cohorte/transversal; 0.5 opcional para ratios, no cambia frecuencias originales ni Fisher; márgenes vacíos limitan inferencia; soporte exacto <=20000.

Tests / Pruebas: engine.test.js; stage04-numeric; Fisher y OR 237/237 históricos
References / Referencias: S10; S11; S12; S13

## Muestreo aleatorio simple
Code: engine.js:60 sampleIndices

`Fisher–Yates parcial; rechazo de enteros fuera del múltiplo aceptable antes de módulo.`

Sin reemplazo; semilla 32 bits reproducible, no criptográfica. Las frecuencias diagnósticas no certifican el generador; la equiprobabilidad depende del modelo de aleatoriedad.

Tests / Pruebas: engine.test.js; stage02-browser
References / Referencias: S1; S14

## Muestreo sistemático
Code: analysis4.js:52–64

`i_j=floor((R+j*N)/n), R entero en 0..N-1, j=0..n-1.`

Orden y periodicidad importan; no se estima varianza para un único inicio no censal.

Tests / Pruebas: stage04-numeric; 464 escenarios históricos
References / Referencias: S15

## Muestreo estratificado
Code: analysis4.js:65–fin

`n_h proporcional por mayores restos; empate por orden de aparición; pi_h=n_h/N_h; w_h=N_h/n_h.`

Todos los estratos deben quedar representados; supuestos de selección independiente por estrato, semilla reproducible.

Tests / Pruebas: stage04-numeric; 13 diseños, 41 estratos históricos
References / Referencias: S16

## Estimación y precisión
Code: planning6.js:14–51

`media=sum(W_h*mean_h); total=N*media; Var=sum(W_h²(1-n_h/N_h)s_h²/n_h); df=sum(n_h-1) no censales; margen=z*sqrt(V*DEFF*FPC/n); FPC=(N-n)/(N-1). Kish ne=N²/sum(n_h*w_h²); DEFF=Var/Var_MAS estimada.`

W_h=N_h/N. IC t aproximado; proporciones 0/1 y límites truncados; si varianza cero no censal, estrato unitario no censal o sistemático no censal, no se informa IC usual. Kish solo pesos. Precisión es planificación; DEFF>0 hasta 100; censo FPC=0.

Tests / Pruebas: stage06-numeric; 135 estimación y 270 precisión, 42 muestras enumeradas históricas
References / Referencias: S1; S2; S16

## Tamaños del efecto
Code: engine.js:56–57

`d=(m1-m2)/s_pooled; g=d*(1-3/(4df-1)); Glass=(m1-m2)/s2; dz=diferencia/SD_dif; dav=diferencia/((s1+s2)/2); drms=diferencia/sqrt((s1²+s2²)/2).`

Estimaciones descriptivas con signo; Hedges usa corrección aproximada; dz, dav y drms no son equivalentes. Glass no definido si s2=0.

Tests / Pruebas: engine.test.js; regresión 01
References / Referencias: S17

[Referencias / References](Referencias.md)

## Referencias complementarias por procedimiento
- Inferencia 2 × 2: S18 (Katz), S19 (Woolf), S20 (Wilson) y S23 (documentación SciPy del método Katz).
- Potencia epidemiológica: S21, referencia para aproximaciones de proporciones; no implica igualdad de resultados para todas las asignaciones.
- Estimación y precisión: S24, efecto de diseño debido exclusivamente a la variabilidad de pesos.
- Distribuciones F/chi-cuadrado: S22, aproximación gamma; los coeficientes y la implementación se conservan intactos.
