# Referencias / References

Fuentes metodológicas y documentación de distribuciones. La correspondencia con cada implementación está en Metodos_ES.md y Methods_EN.md. Las fuentes de alcance parcial y las citas primarias aún no comprobadas se explicitan. / Scope and remaining primary-source gaps are indicated.

- S1: Cochran, W. G. (1977). Sampling techniques (3rd ed.). Wiley.
  - Referencia clásica de muestreo registrada en 10.10; no se consultó el libro completo.
- S2: Penn State. (s. f.). Lesson 2: SRS. STAT 506. https://online.stat.psu.edu/stat506/Lesson02
  - Estimación, tamaño y corrección poblacional.
- S3: R Core Team. (s. f.). The Student t distribution. R stats. https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html
  - Distribución central y no central; no valida el integrador JS por sí sola.
- S4: Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum Associates.
  - Marco conceptual; libro completo no cotejado.
- S5: CRAN. (s. f.). pwr: Basic functions for power analysis [Reference manual]. https://cran.r-project.org/web/packages/pwr/pwr.pdf
  - Potencia h, correlación y tamaños de efecto; convenciones pueden diferir.
- S6: R Core Team. (s. f.). The F distribution. R stats. https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Fdist.html
  - F central/no central.
- S7: Faul, F., Erdfelder, E., Buchner, A., & Lang, A.-G. (2009). Statistical power analyses using G*Power 3.1: Tests for correlation and regression analyses. Behavior Research Methods, 41(4), 1149–1160. https://doi.org/10.3758/BRM.41.4.1149
  - Convenciones de potencia y regresión; no identidad universal entre implementaciones.
- S8: R Core Team. (s. f.). The (non-central) chi-squared distribution. R stats. https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Chisquare.html
  - Distribución usada para contraste numérico.
- S9: R Core Team. (s. f.). Power calculations two sample test for proportions. R stats. https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.prop.test.html
  - Referencia relacionada para dos proporciones; no reproduce necesariamente la formula de asignación desigual.
- S10: R Core Team. (s. f.). Fisher’s exact test for count data. R stats. https://stat.ethz.ch/R-manual/R-devel/library/stats/html/fisher.test.html
  - Orden probabilístico, OR condicional e intervalo exacto.
- S11: Newcombe, R. G. (1998). Interval estimation for the difference between independent proportions: Comparison of eleven methods. Statistics in Medicine, 17(8), 873–890. https://pubmed.ncbi.nlm.nih.gov/9595617/
  - Diferencia de proporciones mediante intervalos score de Wilson.
- S12: Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. Journal of the American Statistical Association, 22(158), 209–212.
  - Referencia histórica; DOI y metadatos verificados en S20. Texto completo no cotejado.
- S13: OpenEpi. (s. f.). Two by two tables. https://www.openepi.com/TwobyTwo/TwobyTwo.htm
  - Comparador funcional; no acredita coincidencia de todos los intervalos. Katz/Woolf: referencias primarias identificadas en S18/S19.
- S14: Black, P. E. (s. f.). Fisher-Yates shuffle. NIST Dictionary of Algorithms and Data Structures. https://xlinux.nist.gov/dads/HTML/fisherYatesShuffle.html
  - Algoritmo de permutación; no certifica mezclador PRNG.
- S15: Penn State. (s. f.). Lesson 8: Systematic sampling. STAT 506. https://online.stat.psu.edu/stat506/Lesson08
  - Supuestos y limitaciones de muestreo sistemático.
- S16: Penn State. (s. f.). Lesson 6: Stratified sampling. STAT 506. https://online.stat.psu.edu/stat506/Lesson06
  - Estimación y varianza estratificadas. Kish: indicador por pesos, no DEFF completo.
- S17: Lakens, D. (2013). Calculating and reporting effect sizes to facilitate cumulative science: A practical primer for t-tests and ANOVAs. Frontiers in Psychology, 4, Article 863. https://doi.org/10.3389/fpsyg.2013.00863
  - Efectos independientes y pareados; drms se documenta como variante propia.

## Referencias complementarias verificadas / Additional verified references

- S18: Katz, D., Baptista, J., Azen, S. P., & Pike, M. C. (1978). Obtaining confidence intervals for the risk ratio in cohort studies. Biometrics, 34(3), 469–474. https://doi.org/10.2307/2530610
  - Metadatos JSTOR verificados; metodo Katz contrastable mediante SciPy (S23).
- S19: Woolf, B. (1955). On estimating the relation between blood group and disease. Annals of Human Genetics, 19(4), 251–253. https://doi.org/10.1111/j.1469-1809.1955.tb01348.x
  - Metadatos PubMed y editorial verificados; referencia historica del intervalo logaritmico OR, no se afirma identidad de toda implementacion.
- S20: Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. Journal of the American Statistical Association, 22(158), 209–212. https://doi.org/10.2307/2276774
  - Metadatos y DOI JSTOR verificados; intervalo score.
- S21: Fleiss, J. L., Tytun, A., & Ury, H. K. (1980). A simple approximation for calculating sample sizes for comparing independent proportions. Biometrics, 36(2), 343–346. https://doi.org/10.2307/2529990
  - Metadatos JSTOR y descripcion tecnica verificados; planificacion aproximada con grupos independientes y posible asignacion desigual; la implementacion local sin correccion se documenta con su formula, no como copia de la ecuacion publicada.
- S22: Lanczos, C. (1964). A precision approximation of the gamma function. Journal of the Society for Industrial and Applied Mathematics, Series B: Numerical Analysis, 1(1), 86–96. https://doi.org/10.1137/0701008
  - Metadatos editoriales SIAM verificados; referencia del metodo de gamma, no atribuye los coeficientes numericos concretos al articulo.
- S23: SciPy developers. (s. f.). RelativeRiskResult.confidence_interval. SciPy 1.14.0 documentation. https://docs.scipy.org/doc/scipy-1.14.0/reference/generated/scipy.stats._result_classes.RelativeRiskResult.confidence_interval.html
  - Documentacion tecnica identifica expresamente el intervalo Katz.
- S24: Statistics Canada. (2015). Existing methods: Kish's haphazard-sampling design-effect measure for unequal weights. https://www150.statcan.gc.ca/n1/pub/12-001-x/2015002/article/14236/02-eng.htm
  - Fuente metodologica oficial: DEFF de Kish por pesos, n*sum(w^2)/(sum(w))^2, no DEFF total.

Las consultas confirman identidad bibliografica y pertinencia metodologica acotada. No se afirma lectura completa de articulos no accesibles ni equivalencia universal de algoritmos.
Bibliographic identity and scoped methodological relevance were checked. Full-text inspection is not claimed for inaccessible articles.
