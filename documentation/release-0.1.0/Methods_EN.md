# Methods, assumptions and limitations | StatPlanLab 0.1.0

Formula review against the 10.10 candidate source; numerical file hashes preserved. The tests listed are historical traceability, not certification or exhaustive review.

## Normal sample size
Code: engine.js:49–55 sampleSize

`z=Phi^-1((1+C)/2); n0=z² V/e²; A=n0*DEFF; nc=A/(1+(A-1)/N); n=max(1,ceil(nc)); invitados=ceil(n/response).`

V=p(1-p) or sigma²; absolute margin; DEFF>=1; integer N. Without N, nc=A. Invitations<=N is a feasibility flag, not a complex-design variance.

Tests / Pruebas: engine.test.js; 229 Excel/R (histórico, no todos los métodos)
References / Referencias: S1; S2

## Normal and t power
Code: engine.js:58–59,197–225; planning5.js:22–41,43–53

`delta=abs(d)*sqrt(n/2) independiente; sqrt(n) una muestra/pares; desigual ne=1/(1/n1+1/n2), df=n1+n2-2; normal: Phi(delta-z)+I(2 colas)Phi(-delta-z); t: colas no centrales.`

n per group or pairs; one-sided anticipated direction. Pooled independent t assumes common variance; integer minimum search; no Welch.

Tests / Pruebas: engine.test.js; stage03-numeric; stage05-numeric; 288 mínimos t históricos
References / Referencias: S3; S4

## Cohen h power
Code: engine.js:276–300 advancedEffect/powerAdvanced/requiredNAdvanced; planning5.js:22–41

`h=2(asin(sqrt(p1))-asin(sqrt(p2))); delta=abs(h)*sqrt(n/2) o sqrt(ne).`

Interior proportions, independent groups; normal approximation with angular transform, not exact binomial power.

Tests / Pruebas: engine.test.js; stage05-numeric
References / Referencias: S4; S5

## Fisher z correlation
Code: engine.js:276–300

`delta=abs(atanh(rho))*sqrt(n-3).`

Pearson null zero, n>=4, |rho|<1; normal approximation under bivariate assumptions.

Tests / Pruebas: engine.test.js; regresión histórica 01
References / Referencias: S4; S5

## Balanced ANOVA
Code: planning3.js:48–63,70–105

`lambda=N*f²; df1=k-1; df2=N-k; cola superior F no central.`

Total N multiple of k, >=2/group; independent normal homoscedastic errors. lambda<=10000.

Tests / Pruebas: stage03-numeric; R vs JS 195 en modelos 03
References / Referencias: S4; S6

## Fixed-design regression
Code: planning3.js:70–112

`lambda=N*f² (entrada ya f²); df1=predictores contrastados; df2=N-predictores totales-1.`

f²=(full R²-reduced R²)/(1-full R²); fixed-design planning noncentrality convention; not adjusted epidemiological models.

Tests / Pruebas: stage03-numeric
References / Referencias: S6; S7

## Chi-squared power
Code: planning3.js:48–49,70–105

`lambda=N*w²; cuantil central y cola no central.`

Asymptotic test, adequate expected cell counts, specified df; not exact.

Tests / Pruebas: stage03-numeric; contraste G*Power comunicado por revisor
References / Referencias: S4; S8

## Epidemiological power
Code: planning3.js:64–88; planning5.js:12–41

`p1=p0*RR (cohorte) o p0*OR/(1-p0+p0*OR); pbar=(n1*p1+n2*p0)/(n1+n2); s0²=pbar(1-pbar)*(1/n1+1/n2); s1²=p1(1-p1)/n1+p0(1-p0)/n2; potencia=Phi((d-z*s0)/s1)+Phi((-d-z*s0)/s1), d=abs(p1-p0).`

Case-control p0 is exposure in controls. Two-sided pooled null and unpooled alternative variances; independent groups, no confounder adjustment.

Tests / Pruebas: stage03-numeric; stage05-numeric
References / Referencias: S9 (método relacionado; no equivalencia exacta con R por asignación desigual)

## 2 by 2 inference
Code: engine.js:227–274; analysis4.js:7–51

`OR=ad/bc; RR=p1/p0; SElogOR=sqrt(1/a+1/b+1/c+1/d); SElogRR=sqrt(1/a-1/(a+b)+1/c-1/(c+d)); Wilson; Newcombe (combina límites Wilson); Pearson, Yates, |phi|; Fisher por orden de probabilidad hipergeométrica; OR condicional e IC por inversión.`

RR/prevalence ratio only cohort/cross-sectional; optional 0.5 for ratios, not raw counts or Fisher; empty margins restrict inference; exact support <=20000.

Tests / Pruebas: engine.test.js; stage04-numeric; Fisher y OR 237/237 históricos
References / Referencias: S10; S11; S12; S13

## Simple random sampling
Code: engine.js:60 sampleIndices

`Fisher–Yates parcial; rechazo de enteros fuera del múltiplo aceptable antes de módulo.`

Without replacement; reproducible 32-bit seed, noncryptographic. Frequency diagnostics do not certify the generator; equal inclusion probabilities depend on randomness assumptions.

Tests / Pruebas: engine.test.js; stage02-browser
References / Referencias: S1; S14

## Systematic sampling
Code: analysis4.js:52–64

`i_j=floor((R+j*N)/n), R entero en 0..N-1, j=0..n-1.`

Order and periodicity matter; no variance estimate for one noncensus start.

Tests / Pruebas: stage04-numeric; 464 escenarios históricos
References / Referencias: S15

## Stratified sampling
Code: analysis4.js:65–fin

`n_h proporcional por mayores restos; empate por orden de aparición; pi_h=n_h/N_h; w_h=N_h/n_h.`

Every stratum must be represented; independently sampled strata assumed, reproducible seed.

Tests / Pruebas: stage04-numeric; 13 diseños, 41 estratos históricos
References / Referencias: S16

## Estimation and precision
Code: planning6.js:14–51

`media=sum(W_h*mean_h); total=N*media; Var=sum(W_h²(1-n_h/N_h)s_h²/n_h); df=sum(n_h-1) no censales; margen=z*sqrt(V*DEFF*FPC/n); FPC=(N-n)/(N-1). Kish ne=N²/sum(n_h*w_h²); DEFF=Var/Var_MAS estimada.`

W_h=N_h/N. Approximate t interval; binary values and clipped bounds; no ordinary interval for noncensus zero variance, singleton or systematic. Kish weights only. Precision is planning; DEFF (0,100]; census FPC=0.

Tests / Pruebas: stage06-numeric; 135 estimación y 270 precisión, 42 muestras enumeradas históricas
References / Referencias: S1; S2; S16

## Effect sizes
Code: engine.js:56–57

`d=(m1-m2)/s_pooled; g=d*(1-3/(4df-1)); Glass=(m1-m2)/s2; dz=diferencia/SD_dif; dav=diferencia/((s1+s2)/2); drms=diferencia/sqrt((s1²+s2²)/2).`

Signed descriptive estimates; approximate Hedges correction; dz, dav and drms differ. Glass undefined if s2=0.

Tests / Pruebas: engine.test.js; regresión 01
References / Referencias: S17

[Referencias / References](Referencias.md)

## Additional references by procedure
- 2 × 2 inference: S18 (Katz), S19 (Woolf), S20 (Wilson) and S23 (SciPy Katz-method documentation).
- Epidemiological power: S21, approximation for independent proportions, not universal equivalence for all allocations.
- Estimation and precision: S24, design effect due solely to weight variation.
- F/chi-square distributions: S22, gamma approximation; numerical coefficients and implementation unchanged.
