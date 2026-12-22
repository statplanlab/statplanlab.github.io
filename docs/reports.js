/* Local report templates; no model calls, uploads or personal-data collection. */
export function composeReport(id, snapshot, lang='es', style='academic'){
  if(!snapshot)throw Error('No calculation available');
  const L=(es,en)=>lang==='en'?en:es;
  const f=(n,d=4)=>n==null||!Number.isFinite(n)?L('no definido','undefined'):Number(n).toLocaleString(lang==='en'?'en-US':'es-CL',{maximumFractionDigits:d});
  const pc=n=>f(n*100,4)+'%';
  const designLabel=d=>({independent:L('dos grupos independientes','two independent groups'),paired:L('mediciones pareadas','paired measurements'),one:L('una muestra','one sample')})[d];
  let title='',body='',detail='',caution='',explain='';
  if(id==='muestra'){
    const {pars:p,r}=snapshot,mean=p.kind==='mean';
    title=L('Cálculo del tamaño muestral','Sample size calculation');
    const pop=p.N==null?L('población de tamaño desconocido o infinito','population of unknown or infinite size'):L('población finita de '+f(p.N,0)+' unidades','finite population of '+f(p.N,0)+' units');
    const objective=mean?L('una media','a mean'):L('una proporción','a proportion');
    const variation=mean?L('desviación estándar esperada de '+f(p.sd),'expected standard deviation of '+f(p.sd)):L('proporción esperada de '+pc(p.p),'expected proportion of '+pc(p.p));
    const margin=mean?f(p.margin)+L(' unidades',' units'):f(p.margin*100)+L(' puntos porcentuales',' percentage points');
    body=L('Se estimó el tamaño muestral para '+objective+' en una '+pop+', con un nivel de confianza de '+pc(p.confidence)+', margen de error de '+margin+', '+variation+' y efecto de diseño de '+f(p.deff)+'. El tamaño mínimo calculado fue de '+f(r.n,0)+' observaciones. Considerando una respuesta esperada de '+pc(p.response)+', se planificaron '+f(r.invite,0)+' invitaciones.',
      'The sample size was estimated for '+objective+' in a '+pop+', using a '+pc(p.confidence)+' confidence level, a margin of error of '+margin+', an '+variation+' and a design effect of '+f(p.deff)+'. The calculated minimum was '+f(r.n,0)+' observations. Assuming a '+pc(p.response)+' expected response rate, '+f(r.invite,0)+' invitations were planned.');
    detail=L('Aproximación normal; n₀ = '+f(r.n0)+'; z = '+f(r.z)+'; n ajustado antes de redondeo = '+f(r.corrected)+'.','Normal approximation; n₀ = '+f(r.n0)+'; z = '+f(r.z)+'; adjusted n before rounding = '+f(r.corrected)+'.');
    caution=L('La precisión depende de los supuestos de variabilidad y del diseño muestral. El ajuste por no respuesta no elimina el sesgo de no respuesta.','Precision depends on variability and sampling-design assumptions. Inflating invitations does not eliminate nonresponse bias.')+(!r.feasible?L(' Las invitaciones superan la población disponible.',' Planned invitations exceed the available population.'):'');
    explain=L('Las observaciones corresponden a respuestas utilizables; las invitaciones son la cantidad a contactar según la respuesta prevista.','Observations are usable responses; invitations are the number to contact given the anticipated response rate.');
  }else if(id==='potencia'){
    const {params:p,n,total,power,mode,target}=snapshot;
    if(snapshot.stage5){
      const r=snapshot.result,t=p.family==='t5',h=p.family==='h5',epi=!t&&!h;
      title=t?L('Medias independientes con asignación desigual','Independent means with unequal allocation'):h?L('Proporciones con asignación desigual','Proportions with unequal allocation'):p.family==='cohort5'?L('Cohorte con asignación desigual','Cohort with unequal allocation'):L('Casos y controles con asignación desigual','Case-control with unequal allocation');
      const method=t?L('Modelo t no central con varianza común','Noncentral t model with common variance'):h?L('Aproximación normal h de Cohen','Cohen h normal approximation'):L('Aproximación normal bilateral con varianza combinada bajo H₀','Two-sided normal approximation with pooled variance under H₀');
      body=method+'; α = '+f(p.alpha)+'; '+L('colas: ','tails: ')+p.tails+'; '+(epi?(p.family==='cohort5'?'RR':'OR')+' = '+f(p.ratio)+'; p₀ = '+f(p.p0)+'; p₁ = '+f(r.p1):'|'+(t?'d':'h')+'| = '+f(p.effect,6))+'; n₁ = '+f(r.n1,0)+'; n₂ = '+f(r.n2,0)+'; '+L('N total = ','Total N = ')+f(total,0)+'; '+L('potencia prevista = ','anticipated power = ')+pc(power)+'.';
      detail=(mode==='a'?L('Mínimo entero con razón exacta ','Integer minimum at exact ratio ')+p.a+':'+p.b+'; '+L('potencia objetivo: ','target power: ')+pc(target)+'. '+L('Invitaciones grupos 1 y 2: ','Group 1 and 2 invitations: ')+f(snapshot.invite1,0)+' / '+f(snapshot.invite2,0)+'.':mode==='s'?L('El efecto indicado es el mínimo detectable para la potencia objetivo de ','The effect shown is the minimum detectable at target power ')+pc(target)+'.':L('Tamaños fijados.','Fixed sample sizes.'))+(t?' ν = '+r.df+'; δ = '+f(r.delta,6)+'.':h?' δ = '+f(r.delta,6)+'.':'');
      caution=t?L('Grupos independientes, normalidad y varianza común; no es el método de Welch.','Independent groups, normality and common variance; not Welch’s method.'):h?L('Aproximación normal, no prueba binomial exacta.','Normal approximation, not an exact binomial test.'):L('Grupos independientes; grupo 1 expuestos o casos, grupo 2 no expuestos o controles. Sin ajuste ni corrección de continuidad.','Independent groups; group 1 exposed or cases, group 2 unexposed or controls. No adjustment or continuity correction.');
      explain=L('La potencia corresponde al efecto previsto y los supuestos especificados.','Power refers to the anticipated effect and specified assumptions.');
    }else if(snapshot.stage3){
      const r=snapshot.result,epi=['cohort','casecontrol'].includes(p.family);
      title=({anova:L('ANOVA de un factor','One-way ANOVA'),chi:L('Chi-cuadrado de Pearson','Pearson chi-square'),regression:L('Regresión lineal múltiple','Multiple linear regression'),cohort:L('Planificación de cohorte','Cohort planning'),casecontrol:L('Planificación de casos y controles','Case-control planning'),'t-sensitivity':L('Sensibilidad de prueba t','t-test sensitivity')})[p.family];
      const method=epi?L('Aproximación normal bilateral','Two-sided normal approximation'):p.family==='chi'?L('Chi-cuadrado no central (asintótico)','Noncentral chi-square (asymptotic)'):p.family==='t-sensitivity'?L('t no central','Noncentral t'):L('F no central (diseño fijo)','Noncentral F (fixed design)');
      body=method+'; '+L('α = ','α = ')+f(p.alpha)+'; '+(epi?(p.family==='cohort'?'RR':'OR')+' = '+f(p.ratio)+'; p₀ = '+f(r.p0)+'; p₁ = '+f(r.p1):snapshot.effectLabel+' = '+f(p.effect,6))+'; '+L('N total = ','Total N = ')+f(total,0)+'; '+L('potencia prevista = ','anticipated power = ')+pc(power)+'. '+(mode==='s'?L('El efecto indicado es el mínimo detectable para el objetivo de ','The effect shown is the minimum detectable at target power ')+pc(target)+'.':mode==='a'?L('Potencia objetivo: ','Target power: ')+pc(target)+'.':'')+(snapshot.invite!==null?' '+L('Invitaciones previstas: ','Planned invitations: ')+f(snapshot.invite,0)+'.':'');
      detail=method+'; '+(r.lambda!==undefined?'λ = '+f(r.lambda)+'; ':'')+(r.df1!==undefined?'df₁ = '+r.df1+'; ':'')+(r.df2!==undefined?'df₂ = '+r.df2+'; ':'')+(p.family==='t-sensitivity'?L('Diseño: ','Design: ')+designLabel(p.design)+'; '+L('colas: ','tails: ')+p.tails+'; n = '+n:'');
      caution=epi?L('Grupos iguales e independientes; aproximación no ajustada, sin corrección de continuidad.','Equal independent groups; unadjusted approximation without continuity correction.'):p.family==='anova'?L('Grupos iguales, observaciones independientes y varianza común.','Equal groups, independent observations and common variance.'):p.family==='regression'?L('Modelo lineal de diseño fijo; justificar predictores, supuestos y f² parcial.','Fixed-design linear model; justify predictors, assumptions and partial f².'):p.family==='chi'?L('Verificar frecuencias esperadas; aproximación asintótica.','Verify expected counts; asymptotic approximation.'):L('Justificar el modelo t y el efecto previsto.','Justify the t model and anticipated effect.');
      explain=L('La potencia se refiere al efecto supuesto, no a resultados observados ni a la probabilidad de que H₁ sea verdadera.','Power refers to the assumed effect, not observed results or the probability that H₁ is true.');
    }else if(p.family==='proportions'||p.family==='correlation'){
      const prop=p.family==='proportions',model=prop?L('dos proporciones independientes, h de Cohen','two independent proportions, Cohen’s h'):L('correlación de Pearson, Fisher z (H₀: ρ = 0)','Pearson correlation, Fisher z (H₀: ρ = 0)');
      title=L('Análisis aproximado de potencia estadística','Approximate statistical power analysis');
      const effect=prop?'p₁ = '+f(p.p1)+'; p₂ = '+f(p.p2):'ρ = '+f(p.rho);
      const sided=p.tails===2?L('bilateral','two-sided'):L('unilateral en la dirección prevista','one-sided in the expected direction');
      body=model+'; '+effect+'; α = '+f(p.alpha)+'; '+sided+'. '+(mode==='a'?L('Potencia objetivo: ','Target power: ')+pc(target)+'. ':'')+L('n total = ','Total n = ')+f(total,0)+(prop?' ('+f(n,0)+L(' por grupo)',' per group)'):'')+'. '+L('Potencia aproximada: ','Approximate power: ')+pc(power)+'.';
      detail=L('Aproximación normal, n de análisis = ','Normal approximation, analysis n = ')+f(n,0)+'.';
      caution=prop?L('Grupos independientes e iguales. No corresponde a una prueba binomial exacta.','Equal independent groups. This is not an exact binomial test.'):L('Pares independientes, normalidad bivariada; aproximación para correlación nula.','Independent pairs, bivariate normality; approximation for zero null correlation.');
      explain=L('La potencia depende de los parámetros y del modelo supuesto.','Power depends on the parameters and assumed model.');
    }else{
    const exact=p.method==='t', powerLabel=exact?L('potencia mediante t no central','power by the noncentral t distribution'):L('potencia aproximada','approximate power');
    title=L('Análisis de potencia estadística','Statistical power analysis');
    const sided=p.tails===2?L('bilateral','two-sided'):L('unilateral en la dirección prevista','one-sided in the expected direction');
    const unit=p.design==='paired'?L('pares','pairs'):L('observaciones','observations');
    const modeText=mode==='a'?L('Se realizó una planificación a priori con potencia objetivo de '+pc(target)+'.','An a priori calculation used a target power of '+pc(target)+'.'):L('Se estimó la potencia para un tamaño muestral fijado.','Power was estimated for a fixed sample size.');
    body=modeText+' '+L('Se consideró un diseño de '+designLabel(p.design)+', hipótesis '+sided+', |d| = '+f(Math.abs(p.d))+', y α = '+f(p.alpha)+'. El tamaño total de análisis fue de '+f(total,0)+' '+unit+(p.design==='independent'?' ('+f(n,0)+' por grupo)':'')+', con '+powerLabel+' de '+pc(power)+'.',
      'The design used '+designLabel(p.design)+', a '+sided+' hypothesis, |d| = '+f(Math.abs(p.d))+', and α = '+f(p.alpha)+'. The total analysis size was '+f(total,0)+' '+unit+(p.design==='independent'?' ('+f(n,0)+' per group)':'')+', with '+powerLabel+' of '+pc(power)+'.');
    detail=exact?L('Método: t no central mediante evaluación numérica; n de análisis = '+f(n,0)+'; grados de libertad = '+f(p.design==='independent'?2*n-2:n-1,0)+'.','Method: numerically evaluated noncentral t; analysis n = '+f(n,0)+'; degrees of freedom = '+f(p.design==='independent'?2*n-2:n-1,0)+'.'):L('Método: aproximación normal, n de análisis = '+f(n,0)+'.','Method: normal approximation, analysis n = '+f(n,0)+'.');
    caution=exact?L('El cálculo corresponde al modelo t no central, evaluado numéricamente. Justificar los supuestos de independencia, normalidad y, para grupos independientes, varianzas comunes; en mediciones pareadas, la normalidad se refiere a las diferencias. La potencia depende del efecto supuesto, no representa la probabilidad de que la hipótesis sea verdadera.','The calculation uses the numerically evaluated noncentral t model. Justify independence, normality and, for independent groups, common variance; for paired measurements, normality refers to differences. Power depends on the assumed effect and is not the probability that a hypothesis is true.'):L('No es una prueba t exacta. La aproximación puede subestimar n en muestras pequeñas. Contrastar con un método exacto antes de aplicar el resultado. La potencia depende del efecto supuesto y no es la probabilidad de que la hipótesis sea verdadera.','This is not an exact t-test. The approximation may underestimate n for small samples. Compare with an exact method before use. Power depends on the assumed effect and is not the probability that a hypothesis is true.');
    explain=L('La potencia es la probabilidad de rechazar la hipótesis nula bajo el efecto y supuestos especificados.','Power is the probability of rejecting the null hypothesis under the specified effect and assumptions.');
    }
  }else if(id==='efecto'){
    const {design,pars:p,r}=snapshot,ind=design==='independent';
    title=L('Estimación del tamaño del efecto','Effect size estimation');
    body=L('Se estimó la diferencia estandarizada de medias para '+designLabel(design)+' (M₁ = '+f(p.m1)+', DE₁ = '+f(p.s1)+'; M₂ = '+f(p.m2)+', DE₂ = '+f(p.s2)+'). ',
      'The standardized mean difference was estimated for '+designLabel(design)+' (M₁ = '+f(p.m1)+', SD₁ = '+f(p.s1)+'; M₂ = '+f(p.m2)+', SD₂ = '+f(p.s2)+'). ')+(ind?L('Se obtuvo d de Cohen = '+f(r.d)+', g de Hedges (aprox.) = '+f(r.g)+' y delta de Glass (grupo 2) = '+f(r.glass)+'.','Cohen’s d = '+f(r.d)+', Hedges’ g (approx.) = '+f(r.g)+', and Glass’s delta (group 2) = '+f(r.glass)+'.'):L('Se obtuvo d_z = '+f(r.dz)+', d_av = '+f(r.dav)+' y g_z (aprox.) = '+f(r.gz)+'.','The estimates were d_z = '+f(r.dz)+', d_av = '+f(r.dav)+', and g_z (approx.) = '+f(r.gz)+'.'));
    detail=ind?L('n₁ = '+f(p.n1,0)+'; n₂ = '+f(p.n2,0)+'; desviación estándar combinada = '+f(r.pooled)+'.','n₁ = '+f(p.n1,0)+'; n₂ = '+f(p.n2,0)+'; pooled standard deviation = '+f(r.pooled)+'.'):L('Número de pares = '+f(p.n,0)+'; correlación entre mediciones = '+f(p.r)+'.','Number of pairs = '+f(p.n,0)+'; correlation between measurements = '+f(p.r)+'.');
    caution=L('El signo depende del orden de las medias. La magnitud se interpreta respecto del fenómeno, la escala y el diseño; no demuestra significación estadística ni causalidad. d_av utiliza la media aritmética de las desviaciones estándar. d_z y d_av no son intercambiables.','The sign depends on the order of the means. Interpret magnitude in the context of the outcome, scale and design; it does not establish statistical significance or causality. d_av uses the arithmetic mean of the standard deviations. d_z and d_av are not interchangeable.');
    explain=L('La diferencia estandarizada expresa la separación entre medias en unidades de desviación estándar, según el estimador utilizado.','The standardized difference expresses the separation between means in standard deviation units, according to the chosen estimator.');
  }else if(id==='seleccion'){
    const {N,n,seed}=snapshot,method=snapshot.method??'srs';
    title=method==='systematic'?L('Muestreo sistemático sin reemplazo','Systematic sampling without replacement'):method==='stratified'?L('Muestreo estratificado proporcional sin reemplazo','Proportional stratified sampling without replacement'):L('Muestreo aleatorio simple sin reemplazo','Simple random sampling without replacement');
    body=L('Se seleccionaron '+f(n,0)+' unidades de un marco elegible de '+f(N,0)+' mediante '+title.toLowerCase()+'. La fracción muestral fue de '+pc(n/N)+' y se utilizó la semilla reproducible '+String(seed)+'.','A sample of '+f(n,0)+' units was selected from an eligible frame of '+f(N,0)+' using '+title.toLowerCase()+'. The sampling fraction was '+pc(n/N)+' and the reproducible seed was '+String(seed)+'.');
    detail=method==='stratified'?L('Asignación proporcional por restos mayores, '+f(snapshot.strataCount,0)+' estratos; πₕ = nₕ/Nₕ, ponderador = Nₕ/nₕ. Rango de probabilidades: ','Largest-remainder proportional allocation, '+f(snapshot.strataCount,0)+' strata; πₕ = nₕ/Nₕ, weight = Nₕ/nₕ. Probability range: ')+f(snapshot.piMin,8)+' – '+f(snapshot.piMax,8)+'.':method==='systematic'?L('Salto fraccionario = ','Fractional interval = ')+f(snapshot.interval,8)+'; '+L('fase aleatoria R = ','random phase R = ')+snapshot.offset+'; π = '+f(n/N,8)+'; w = '+f(N/n,8)+'.':L('Probabilidad de inclusión = '+f(n/N,8)+'; ponderador de diseño = '+f(N/n,8)+'. Algoritmo SPL-counter32-v1, Fisher–Yates parcial con rechazo.','Inclusion probability = '+f(n/N,8)+'; design weight = '+f(N/n,8)+'. SPL-counter32-v1 algorithm, partial Fisher–Yates with rejection.');
    caution=L('La selección opera sobre filas del marco. Verificar elegibilidad, duplicados, cobertura y no respuesta antes de inferir a la población objetivo. La reproducción exige el mismo orden de filas y la misma versión del algoritmo.','Selection operates on frame rows. Verify eligibility, duplicates, coverage and nonresponse before inferring to the target population. Reproduction requires the same row order and algorithm version.')+(method==='systematic'?L(' Revisar periodicidad y estimación de varianza según el diseño.',' Check periodicity and design-specific variance estimation.'):method==='stratified'?L(' Usar ponderadores por estrato y varianza apropiada al diseño; no asumir MAS global.',' Use stratum-specific weights and appropriate design variance; do not assume global SRS.'):'');
    if(snapshot.inference6){
      const q=snapshot.inference6,r=q.result,prop=q.kind==='proportion',sc=prop?100:1,suf=prop?'%':'';
      const val=x=>x==null?L('no estimable','not estimable'):f(x*sc,6)+suf;
      body+=' '+L('Estimación ponderada para la variable seleccionada: ','Weighted estimate for the selected outcome: ')+val(r.estimate)+'; '+L('total estimado: ','estimated total: ')+f(r.total,6)+'; '+L('EE: ','SE: ')+val(r.se)+'; '+L('IC: ','CI: ')+(r.lower===null?L('no estimable','not estimable'):val(r.lower)+' – '+val(r.upper))+'.';
      body+=' '+L('DEFF frente a MAS: ','DEFF vs SRS: ')+f(r.deff,6)+'; '+L('n efectivo de Kish: ','Kish effective n: ')+f(r.kishN,3)+'.';
      caution+=' '+({ok:L('IC t de Wald aproximado.','Approximate t-Wald CI.'),census:L('Censo del marco; no incluye errores de medición.','Frame census; measurement error not included.'),systematic:L('No se estima varianza con un único inicio sistemático.','Variance not estimated with a single systematic start.'),singleton:L('Estrato no censado con una unidad: varianza no estimable.','Noncensus singleton stratum: variance not estimable.'),'zero-variance':L('Varianza observada cero sin censo; IC no presentado.','Observed zero variance without census; CI not shown.')}[r.status]??'')+' '+L('Kish refleja dispersión de pesos, no toda la varianza del diseño.','Kish reflects weight dispersion, not full design variance.');
    }
    explain=L('Sin reemplazo significa que cada fila puede seleccionarse como máximo una vez.','Without replacement means that each row can be selected at most once.');
  }else if(id==='epi'){
    const {data,r,x4}=snapshot;
    if(!r.metrics)throw Error(L('Recalcule la tabla 2 × 2 para usar el nuevo método.','Recalculate the 2 × 2 table to use the new method.'));
    const {design,confidence,metrics:m}=r,cross=design==='cross',cc=design==='casecontrol';
    const number=x=>x!==0&&Math.abs(x)<.0001?x.toExponential(3):f(x,4);
    const ratio=x=>x.status==='infinite'?L('infinita','infinite'):x.status==='undefined'?L('no definida','undefined'):number(x.estimate);
    const ci=(x,scale=1,unit='')=>x.ci?L('IC ','CI ')+pc(confidence)+' ['+number(x.ci[0]*scale)+'; '+number(x.ci[1]*scale)+']'+unit:L('IC no estimable','CI not estimable');
    const ratioText=(label,x)=>label+' = '+ratio(x)+L(' (cruda',' (raw')+
      (r.correctionApplied?L('; corregida = ','; corrected = ')+ratio(x.used):'')+'; '+ci(x)+', '+(x.method==='katz'?'Katz':'Woolf')+L(' logarítmico',' log')+')';
    const propText=(label,x,unit)=>label+' = '+number(x.estimate*100)+unit+' ('+ci(x,100,unit)+', '+(x.method==='wilson'?'Wilson':'Newcombe')+')';
    const dl={cohort:L('cohorte, riesgo acumulado','cohort, cumulative risk'),cross:L('transversal, prevalencia','cross-sectional, prevalence'),casecontrol:L('casos y controles no apareados','unmatched case-control')}[design];
    title=L('Medidas de asociación e intervalos de confianza (tabla 2 × 2)','Association measures and confidence intervals (2 × 2 table)');
    const rrLabel=cross?L('Razón de prevalencias (RP)','Prevalence ratio (PR)'):L('Razón de riesgos (RR)','Risk ratio (RR)');
    body=L('Se analizaron '+f(r.N,0)+' observaciones en una tabla 2 × 2 para un diseño de '+dl+'. ','A 2 × 2 table of '+f(r.N,0)+' observations was analyzed for a '+dl+' design. ')+
      [ratioText(cross?L('odds ratio de prevalencia (OR)','prevalence odds ratio (OR)'):'odds ratio (OR)',m.or),...(cc?[]:[
        ratioText(rrLabel,m.rr),propText(cross?L('Prevalencia en expuestos','Prevalence in exposed'):L('Riesgo en expuestos','Risk in exposed'),m.r1,'%'),
        propText(cross?L('Prevalencia en no expuestos','Prevalence in unexposed'):L('Riesgo en no expuestos','Risk in unexposed'),m.r0,'%'),
        propText(cross?L('Diferencia de prevalencias','Prevalence difference'):L('Diferencia de riesgos','Risk difference'),m.rd,' pp')])].join('; ')+'.';
    detail=L('Frecuencias originales (a, b, c, d): ','Original counts (a, b, c, d): ')+data.map(x=>f(x,0)).join(', ')+'. '+L('Frecuencias utilizadas para las razones: ','Counts used for ratios: ')+r.ratioCounts.map(x=>f(x)).join(', ')+'. '+L('Confianza bilateral: ','Two-sided confidence: ')+pc(confidence)+'.';
    caution=(cc?L('No se estimaron riesgos ni prevalencias poblacionales, dado el muestreo por condición de caso/control. ','Population risks or prevalences were not estimated because of sampling by case/control status. '):'')+
      (r.correctionApplied?L('Se aplicó una corrección de 0,5 a las cuatro celdas para las razones y sus IC; las proporciones y diferencias permanecen crudas. ','A 0.5 correction was applied to all four cells for ratios and their CIs; proportions and differences remain raw. '):
       r.zero==='half'?L('La corrección solicitada no se aplicó porque no había ceros o existía un margen vacío. ','The requested correction was not applied because there were no zeros or a margin was empty. '):L('No se corrigieron las celdas cero. ','No zero-cell correction was used. '))+
      (r.sparse?L('Una frecuencia esperada es menor que 5; los IC logarítmicos pueden tener cobertura inadecuada. ','An expected count is below 5; log CIs may have poor coverage. '):'')+
      L('Estimaciones sin ajuste por confusión, ponderación o dependencia. Los IC logarítmicos de razones son aproximados; el IC exacto de OR se identifica por separado. No inferir causalidad.','Estimates are unadjusted for confounding, weights or dependence. Log ratio CIs are approximate; the exact OR CI is identified separately. Do not infer causality.');
    if(x4){
      const ep=x4.exact,pear=x4.pearson,showP=v=>v===0?L('por debajo de precisión','below numerical precision'):number(v);
      if(pear)body+=' '+L('Pearson χ² = ','Pearson χ² = ')+number(pear.statistic)+'; p = '+showP(pear.p)+'; '+L('Yates p = ','Yates p = ')+showP(pear.pYates)+'; |φ| = '+number(pear.phi)+'.';
      if(ep)body+=' '+L('Fisher bilateral p = ','Two-sided Fisher p = ')+showP(ep.p)+'; '+L('OR condicional = ','conditional OR = ')+(ep.estimateInfinite?'∞':number(ep.estimate))+'; '+L('IC exacto ','exact CI ')+pc(confidence)+' ['+number(ep.lower)+'; '+(ep.upperInfinite?'∞':number(ep.upper))+'].';
      else detail+=' '+L('Fisher no disponible: margen vacío o límite de soporte.','Fisher unavailable: empty margin or support limit.');
      caution+=' '+L('Pruebas con frecuencias originales, sin corrección de celdas cero; Fisher e IC condicional con márgenes fijos. Pearson/Yates son aproximaciones.','Tests use original counts without zero-cell correction; Fisher and conditional CI use fixed margins. Pearson/Yates are approximations.');
    }
    explain=L('La OR compara odds, mientras que la razón de riesgos o prevalencias compara proporciones; las medidas no son intercambiables.','The OR compares odds, whereas risk or prevalence ratios compare proportions; these measures are not interchangeable.');
  } else if(id==='lab'){
    const {n,s,confidence,se,e}=snapshot;
    title=L('Exploración de precisión de una media','Exploration of mean precision');
    body=L('Con n = '+f(n,0)+', desviación estándar conocida de '+f(s)+' y confianza de '+pc(confidence)+', el error estándar teórico fue '+f(se)+' y el margen de error aproximado fue '+f(e)+' unidades.','With n = '+f(n,0)+', a known standard deviation of '+f(s)+' and '+pc(confidence)+' confidence, the theoretical standard error was '+f(se)+' and the approximate margin of error was '+f(e)+' units.');
    detail='SE = σ / √n.';
    caution=L('Ejercicio teórico basado en normalidad y desviación estándar conocida; no corresponde a estimaciones de una base observada.','Theoretical exercise assuming normality and a known standard deviation; these are not estimates from an observed dataset.');
    explain=L('Al aumentar n, el error estándar disminuye si la desviación estándar permanece constante.','As n increases, the standard error decreases if the standard deviation remains constant.');
  }else throw Error('Unknown report type');
  const standard=L('Borrador generado localmente por StatPlanLab v0.1.0 (software sin certificación externa). Revisar parámetros y supuestos antes de citar.','Draft generated locally by StatPlanLab v0.1.0 (software without external certification). Verify parameters and assumptions before citing.');
  const text=[title,body, ...(style==='student'?[explain]:[]), ...(style==='technical'?[detail]:[]), caution,standard].join('\n\n');
  const prompt=[L('Actúa como asesor metodológico. Revisa y mejora la redacción en español para un '+(style==='student'?'informe de estudiante':style==='technical'?'informe técnico':'artículo o tesis')+'. Conserva cada cifra y el método. No inventes antecedentes, diseños, hipótesis, pruebas, significación, referencias ni resultados no informados. Señala los supuestos pendientes, distingue planificación de resultados observados y advierte cuando el método es aproximado. Devuelve un párrafo utilizable y observaciones de revisión por separado.',
      'Act as a methodological adviser. Review and refine the English wording for a '+(style==='student'?'student report':style==='technical'?'technical report':'paper or thesis')+'. Preserve every value and method. Do not invent background, design, hypotheses, tests, significance, references or unreported results. Identify assumptions to verify, distinguish planning from observed results, and flag approximate methods. Return a usable paragraph and separate review notes.'),title,body,detail,caution].join('\n\n');
  return {title,text,prompt};
}

// Stage 07: deterministic, bilingual guidance; no AI calls.
const GUIDE7=[
 [
  "muestra",
  "muestra",
  "Estimar una proporción o media",
  "Estimate a proportion or mean",
  "Planifica por precisión: intervalo de confianza y margen de error.",
  "Plan for precision: confidence level and margin of error.",
  "Define población, variabilidad prevista, efecto de diseño y respuesta esperada.",
  "Define population, anticipated variability, design effect and expected response.",
  "La aproximación normal requiere supuestos; no garantiza representatividad.",
  "The normal approximation requires assumptions; it does not guarantee representativeness."
 ],
 [
  "potencia",
  "potencia",
  "Comparar dos medias independientes",
  "Compare two independent means",
  "Potencia t no central para grupos independientes; admite asignación igual o desigual.",
  "Noncentral t power for independent groups; equal or unequal allocation is available.",
  "Define diferencia relevante, desviación estándar común, α, colas, potencia y razón de asignación.",
  "Specify relevant difference, common standard deviation, alpha, tails, power and allocation ratio.",
  "El modelo supone varianza común; no corresponde a Welch.",
  "The model assumes common variance; it is not Welch’s test."
 ],
 [
  "paired",
  "potencia",
  "Comparar mediciones pareadas",
  "Compare paired measurements",
  "Potencia t no central para diferencias dentro de cada par.",
  "Noncentral t power for within-pair differences.",
  "Define d_z usando la desviación estándar de las diferencias, no la de cada medición.",
  "Define d_z using the standard deviation of differences, not that of each measurement.",
  "La unidad de análisis es el par; comprueba independencia entre pares.",
  "The analysis unit is the pair; verify independence between pairs."
 ],
 [
  "one",
  "potencia",
  "Comparar una media con un valor",
  "Compare one mean with a reference",
  "Potencia t no central de una muestra.",
  "One-sample noncentral t power.",
  "Define diferencia respecto del valor de referencia y desviación estándar esperada.",
  "Specify the difference from the reference and expected standard deviation.",
  "No presupone que la diferencia relevante tenga un valor convencional.",
  "Do not assume a conventional value for the relevant difference."
 ],
 [
  "proportions",
  "potencia",
  "Comparar proporciones independientes",
  "Compare independent proportions",
  "Aproximación normal basada en h de Cohen.",
  "Normal approximation based on Cohen’s h.",
  "Define ambas proporciones previstas, colas, α, potencia y asignación.",
  "Specify both anticipated proportions, tails, alpha, power and allocation.",
  "No es una prueba binomial exacta; no usar como modelo de datos pareados.",
  "This is not an exact binomial test; do not use it for paired data."
 ],
 [
  "correlation",
  "potencia",
  "Planificar una correlación Pearson",
  "Plan a Pearson correlation",
  "Aproximación Fisher z para contrastar correlación nula.",
  "Fisher z approximation for testing zero correlation.",
  "Define magnitud relevante de ρ, α y potencia; pares independientes.",
  "Specify relevant magnitude of rho, alpha and power; independent pairs.",
  "Supone normalidad bivariada; no corresponde a Spearman.",
  "Assumes bivariate normality; it is not Spearman correlation."
 ],
 [
  "anova",
  "potencia",
  "Comparar medias de tres o más grupos",
  "Compare means across three or more groups",
  "ANOVA de un factor equilibrado, potencia mediante F no central.",
  "Balanced one-way ANOVA, noncentral F power.",
  "Define f, cantidad de grupos, α y potencia.",
  "Specify f, group count, alpha and power.",
  "No modela medidas repetidas, heterocedasticidad ni comparaciones post hoc.",
  "Does not model repeated measures, unequal variances or post-hoc contrasts."
 ],
 [
  "chi",
  "potencia",
  "Planificar una prueba chi-cuadrado",
  "Plan a chi-square test",
  "Potencia asintótica de Pearson con w y grados de libertad.",
  "Asymptotic Pearson power with w and degrees of freedom.",
  "Define dimensiones de tabla, alternativas plausibles y frecuencias esperadas.",
  "Specify table dimensions, plausible alternatives and expected counts.",
  "No es una prueba exacta ni corrige frecuencias pequeñas.",
  "Not an exact test and does not correct sparse counts."
 ],
 [
  "regression",
  "potencia",
  "Planificar regresión lineal múltiple",
  "Plan multiple linear regression",
  "Modelo F no central de diseño fijo.",
  "Fixed-design noncentral F model.",
  "Define f², predictores totales y evaluados, α y potencia.",
  "Specify f², total and tested predictors, alpha and power.",
  "No equivale a potencia de regresión logística, multinivel ni SEM.",
  "Not power for logistic, multilevel regression or SEM."
 ],
 [
  "cohort",
  "potencia",
  "Planificar un estudio de cohorte",
  "Plan a cohort study",
  "Aproximación bilateral para dos riesgos independientes.",
  "Two-sided approximation for two independent risks.",
  "Define riesgo basal, RR previsto y razón de asignación.",
  "Specify baseline risk, anticipated RR and allocation ratio.",
  "No modela tiempo hasta evento, censura ni confusión.",
  "Does not model time to event, censoring or confounding."
 ],
 [
  "casecontrol",
  "potencia",
  "Planificar casos y controles",
  "Plan a case-control study",
  "Aproximación bilateral para dos proporciones de exposición independientes.",
  "Two-sided approximation for two independent exposure proportions.",
  "Define exposición en controles, OR prevista y razón de asignación.",
  "Specify exposure among controls, anticipated OR and allocation ratio.",
  "No corresponde a casos y controles apareados ni ajustados.",
  "Not a matched or adjusted case-control design."
 ],
 [
  "efecto",
  "efecto",
  "Cuantificar un efecto entre medias",
  "Quantify an effect between means",
  "Elige d de Cohen, g de Hedges o delta de Glass según el diseño.",
  "Choose Cohen’s d, Hedges’ g or Glass’s delta according to the design.",
  "Define medias, desviaciones estándar, tamaños y dependencia.",
  "Specify means, standard deviations, sample sizes and dependence.",
  "No confundas d_z, d_av y d agrupada; no interpretes una magnitud sin contexto.",
  "Do not confuse d_z, d_av and pooled d; interpret magnitude in context."
 ],
 [
  "seleccion",
  "seleccion",
  "Seleccionar una muestra aleatoria simple",
  "Select a simple random sample",
  "Selecciona sin reemplazo a partir del marco.",
  "Select without replacement from the frame.",
  "Verifica elegibilidad, unicidad, cobertura y semilla.",
  "Verify eligibility, uniqueness, coverage and seed.",
  "La aleatoriedad no corrige errores de cobertura ni no respuesta.",
  "Randomization does not correct coverage errors or nonresponse."
 ],
 [
  "systematic",
  "seleccion",
  "Seleccionar muestra sistemática",
  "Select a systematic sample",
  "Usa un inicio aleatorio y salto fraccionario.",
  "Use a random start and fractional interval.",
  "Revisa el orden del marco y la periodicidad.",
  "Review frame order and periodicity.",
  "La varianza no se estima con un único inicio sin supuestos adicionales.",
  "Variance is not estimated with a single start without additional assumptions."
 ],
 [
  "stratified",
  "seleccion",
  "Seleccionar por estratos y estimar",
  "Select by strata and estimate",
  "Asignación proporcional sin reemplazo; estimación ponderada.",
  "Proportional allocation without replacement; weighted estimation.",
  "Define estratos exhaustivos y mutuamente excluyentes; verifica n por estrato.",
  "Define exhaustive, mutually exclusive strata; check n per stratum.",
  "No conglomerados; estratos unitarios no censados impiden estimar varianza.",
  "No clusters; noncensus singleton strata prevent variance estimation."
 ],
 [
  "epi",
  "epi",
  "Analizar una tabla 2 × 2",
  "Analyze a 2 × 2 table",
  "Elige cohorte, transversal o casos y controles; RR/RP/OR según diseño.",
  "Choose cohort, cross-sectional or case-control; RR/PR/OR according to design.",
  "Usa frecuencias originales; examina celdas pequeñas y márgenes vacíos.",
  "Use original counts; inspect sparse cells and empty margins.",
  "Medidas crudas; asociación no demuestra causalidad.",
  "Crude measures; association does not establish causation."
 ],
 [
  "precision",
  "muestra",
  "Evaluar precisión con n fijado",
  "Evaluate precision at fixed n",
  "Usa la sección de precisión prevista y el DEFF supuesto.",
  "Use the expected precision section and assumed DEFF.",
  "Define n, población, variabilidad y confianza.",
  "Specify n, population, variability and confidence.",
  "No es una estimación del DEFF observado.",
  "This is not an estimate of observed DEFF."
 ],
 [
  "unsupported",
  null,
  "Otro diseño (conglomerados, modelos ajustados, SEM)",
  "Other design (clusters, adjusted models, SEM)",
  "El modelo específico no está implementado.",
  "The specific model is not implemented.",
  "Consulta métodos apropiados y justifica el diseño antes de calcular.",
  "Consult appropriate methods and justify the design before calculating.",
  "No extrapoles resultados de las herramientas actuales a este diseño.",
  "Do not extrapolate current tool results to this design."
 ]
];

export function guide7Options(lang='es'){
  if(!['es','en'].includes(lang))throw Error('Unsupported language');
  const i=lang==='en'?1:0;
  return GUIDE7.map(r=>[r[0],r[2+i]]);
}
export function guide7(id,lang='es'){
  if(!['es','en'].includes(lang))throw Error('Unsupported language');
  const r=GUIDE7.find(x=>x[0]===id);
  if(!r)throw Error('Unknown research objective');
  const i=lang==='en'?1:0;
  return {id,target:r[1],label:r[2+i],recommendation:r[4+i],checks:r[6+i],limits:r[8+i]};
}
export function composeSession7(cache,lang='es',style='academic'){
  if(!['es','en'].includes(lang)||!['academic','student','technical'].includes(style))throw Error('Invalid report options');
  if(!(cache instanceof Map))throw Error('Expected calculation map');
  const ids=['muestra','potencia','efecto','seleccion','epi','lab'].filter(id=>cache.has(id));
  if(!ids.length)throw Error('No supported calculations available');
  const es=lang==='es';
  const sections=ids.map(id=>({id,...composeReport(id,cache.get(id),lang,style)}));
  const title=es?'StatPlanLab | Informe de sesión':'StatPlanLab | Session report';
  const notice=es?'Borradores locales de cálculos independientes. No implican que correspondan a un mismo estudio. Revisa los supuestos, cifras y confidencialidad antes de compartir.':'Local drafts from independent calculations. They need not refer to the same study. Review assumptions, values and confidentiality before sharing.';
  const text=[title,notice,...sections.map((s,i)=>(i+1)+'. '+s.text)].join('\n\n');
  return {title,text,count:sections.length,ids};
}
