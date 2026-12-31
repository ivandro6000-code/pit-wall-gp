/* Race engineer: speaks the selected language, plus jokes. Also new menu strings (player number, AI difficulty). */
const ENGL = {
en: {
  pre: 'Engineer: ', rc: 'Race control / weather: ',
  noLaps: 'No flying laps yet – go out when ready.', clear: 'You’re clear. Pit lane limit, then push on the out-lap.',
  sgDone: 'Stop-go done. Need tyres? Box again on another visit.', tpDone: 'Time penalty done. Changing tyres.',
  inBox: 'In the box. {0}', inBoxDef: 'Press L for laps, ↑ to go out again.', boxDebrief: 'Box for a full debrief and lap list.',
  noLapsHud: 'No laps yet. Go out, then box for feedback.',
  tipQuali: 'Softs when dry. One clean flying lap. Traffic costs tenths.', tipPractice: 'Build tyre temp on the out-lap. Try Soft and Medium, compare wear.',
  introPractice: 'Practice – in the garage. ↑ to leave, L for lap times & engineer feedback. Box anytime to debrief.',
  introQuali: 'Qualifying – garage. ↑ when ready for a flyer. Softs when dry. L = debrief & lap list.',
  introRace: 'Formation lap – warm the tyres, then line up for the start.', wx: ' Weather: {0}.',
  goodLuck: 'Good luck – radio is open.',
  goodLuckRace: 'Lights out… good luck. Gaps and strategy on this channel.',
  goodLuckQuali: 'Good luck – one clean flyer when you’re ready.',
  goodLuckPractice: 'Good luck out there – build the tyres, then push.',
  gapAhead: 'Gap to {0} ahead is {1}s.',
  gapBehind: 'Gap to {0} behind is {1}s.',
  sgBox: 'Stop-go at our box. 10 seconds, no tyres, no wing.', dtGo: 'Drive-through. Pit lane limit, no stop.', dtServed: 'Drive-through served. Push when clear.',
  timePenSet: '+{0}s. At the next stop the crew waits that long before touching the car.',
  dtSet: 'Drive-through. Enter the pits, do not stop, exit the lane.', sgSet: '10s stop-go at our garage. Hold 10s – crew must not touch the car.',
  fbNone: 'Box when you want a debrief. Press L in the garage for lap times.', fbDeleted: 'Lap deleted – track limits. Stay inside the white line next time.',
  fbPB: 'Personal best! {0} on {1}.', fbClose: 'Close – {0} (+{1}s). Small gains left.', fbMid: '{0} (+{1}s to PB). Check mid-corner speed.',
  fbOff: '{0} is +{1}s off. Traffic or cold tyres?', fbSector: ' Sector {0} costs most.', fbSoft: ' Softs are usually faster in quali.',
  fbWet: ' Track is wet – inters or wets next time.', fbDry: ' Slicks will be quicker now it’s dry.',
  yellow: 'Yellow flags – lift, no overtaking. Safety car is being prepared.', sc: 'Safety car – stay in formation, gap to the car ahead, tyres will cool.',
  red: 'Red flag – slow down and head for the pit lane.', punc: 'Puncture confirmed – box this lap, box box!',
  wetHeavy: 'Standing water – these slicks are dangerous. Box for full wets.', wetLight: 'Track is wet – inters or wets. You’re sliding, box when you can.',
  dryWetTyre: 'Track is dry – wet tyres will overheat. Box for slicks.', fwDmg: 'Front wing damage – understeer. We can fit a new wing on the next stop.',
  tyreDone: 'Tyres are done – cliff is coming. Box for a fresh set.', tyreWear: 'Tyre wear around {0}% – plan a stop in the next couple of laps.', tyreCliffWarn: '{0}s near the cliff at {1}% – pace will drop hard soon.', tyreCliff: '{0}s over the cliff ({1}%). Sliding – box this lap if you can.',
  tyreHot: 'Tyres are overheating – short-shift, reduce mid-corner load.', tyreCold: 'Tyres still cold – give them a couple of corners, don’t push yet.',
  dmg: 'Car damage building – avoid kerbs and contact if you can.', sgPend: 'Stop-go pending – stop 10s at our garage. Crew cannot touch the car.',
  dtPend: 'Drive-through pending – enter the pits and go straight through, no stop.', tpPend: '+{0}s pending – next stop: crew waits that long first, or it adds at the finish.',
  tlWarn: 'Track limits – keep it inside the white line. Laps can be deleted.', twoLaps: 'Two laps to go – bring it home, manage the tyres.',
  lastLap: 'Last lap – push if you have the tyres, otherwise safe mode.', ersLow: 'ERS low – harvest on the straights, save a hit for the exit.',
  leading: 'You’re leading – keep it clean, consistent pace.', drsClose: 'Car ahead is within DRS range soon – stay close.', pPos: 'P{0} – pace is fine. Looking at weather and tyre life.',
  jokes: [
    'Quick tip: the brake pedal is the left one. Just saying.', 'Fun fact: the barriers are not part of the racing line.',
    'That lap was so smooth, even the tyres want an autograph.', 'Reminder: the car goes faster when it stays on the tarmac.',
    'The pit crew says hi. And that they are very, very bored.', 'Don’t worry about the gap to the car ahead. Okay, worry a little.',
    'I asked strategy for advice. They said “drive faster”. Geniuses.', 'Box, box! ...just kidding. Keep pushing.'
  ]
},
pt: {
  pre: 'Engenheiro: ', rc: 'Direção de prova / meteorologia: ',
  noLaps: 'Ainda sem voltas rápidas – sai quando estiveres pronto.', clear: 'Estás livre. Limite da pit lane, depois ataca na volta de saída.',
  sgDone: 'Stop-go cumprido. Precisas de pneus? Entra outra vez.', tpDone: 'Penalização cumprida. A trocar pneus.',
  inBox: 'Na box. {0}', inBoxDef: 'Prime L para ver voltas, ↑ para sair outra vez.', boxDebrief: 'Entra na box para o relatório completo e lista de voltas.',
  noLapsHud: 'Ainda sem voltas. Sai e depois entra na box para feedback.',
  tipQuali: 'Macios no seco. Uma volta limpa. O tráfego custa décimas.', tipPractice: 'Aquece os pneus na volta de saída. Experimenta Macio e Médio e compara o desgaste.',
  introPractice: 'Treino livre – na garagem. ↑ para sair, L para tempos e feedback. Entra na box quando quiseres.',
  introQuali: 'Qualificação – garagem. ↑ quando estiveres pronto. Macios no seco. L = relatório e voltas.',
  introRace: 'Volta de formação – aquece os pneus e alinha para a partida.', wx: ' Meteorologia: {0}.',
  sgBox: 'Stop-go na nossa box. 10 segundos, sem pneus, sem asa.', dtGo: 'Drive-through. Limite da pit lane, sem parar.', dtServed: 'Drive-through cumprido. Ataca quando houver pista livre.',
  timePenSet: '+{0}s. Na próxima paragem a equipa espera esse tempo antes de tocar no carro.',
  dtSet: 'Drive-through. Entra nas boxes, não pares, sai da pit lane.', sgSet: 'Stop-go de 10s na nossa garagem. Espera 10s – a equipa não pode tocar no carro.',
  fbNone: 'Entra na box quando quiseres um relatório. L na garagem mostra os tempos.', fbDeleted: 'Volta anulada – limites da pista. Fica dentro da linha branca.',
  fbPB: 'Melhor pessoal! {0} com {1}.', fbClose: 'Perto – {0} (+{1}s). Faltam pequenos ganhos.', fbMid: '{0} (+{1}s do melhor). Verifica a velocidade a meio da curva.',
  fbOff: '{0} está +{1}s fora. Tráfego ou pneus frios?', fbSector: ' O setor {0} custa mais.', fbSoft: ' Os macios costumam ser mais rápidos na qualificação.',
  fbWet: ' Pista molhada – intermédios ou chuva da próxima vez.', fbDry: ' Os slicks são mais rápidos agora que secou.',
  yellow: 'Bandeiras amarelas – levanta o pé, sem ultrapassagens. O safety car está a ser preparado.', sc: 'Safety car – mantém a formação e a distância, os pneus vão arrefecer.',
  red: 'Bandeira vermelha – abranda e vai para a pit lane.', punc: 'Furo confirmado – entra nesta volta, box box!',
  wetHeavy: 'Aquaplanagem – estes slicks são perigosos. Entra para pneus de chuva.', wetLight: 'Pista molhada – intermédios ou chuva. Estás a derrapar, entra quando puderes.',
  dryWetTyre: 'Pista seca – os pneus de chuva vão sobreaquecer. Entra para slicks.', fwDmg: 'Asa dianteira danificada – subviragem. Podemos trocar na próxima paragem.',
  tyreDone: 'Pneus no fim – o penhasco vem aí. Entra para um jogo novo.', tyreWear: 'Desgaste dos pneus perto de {0}% – planeia parar nas próximas voltas.', tyreCliffWarn: '{0} perto do cliff a {1}% – o ritmo vai cair já.', tyreCliff: '{0} passou o cliff ({1}%). Derrapagem – box nesta volta.',
  tyreHot: 'Pneus a sobreaquecer – menos carga a meio da curva.', tyreCold: 'Pneus ainda frios – dá-lhes umas curvas, não ataques já.',
  dmg: 'Dano no carro a aumentar – evita lancis e contacto.', sgPend: 'Stop-go pendente – pára 10s na nossa garagem. A equipa não pode tocar no carro.',
  dtPend: 'Drive-through pendente – entra nas boxes e passa direto, sem parar.', tpPend: '+{0}s pendentes – na próxima paragem a equipa espera esse tempo, ou soma-se no fim.',
  tlWarn: 'Avisos de limites da pista – a próxima infração são +5s.', twoLaps: 'Faltam duas voltas – leva-o para casa, gere os pneus.',
  lastLap: 'Última volta – ataca se tiveres pneus, senão modo seguro.', ersLow: 'ERS baixo – recarrega nas retas e guarda um disparo para a saída.',
  leading: 'Estás na liderança – mantém limpo, ritmo constante.', drsClose: 'O carro da frente fica em zona de DRS em breve – mantém-te perto.', pPos: 'P{0} – ritmo bom. A vigiar meteorologia e pneus.',
  jokes: [
    'Dica rápida: o pedal do travão é o da esquerda. Só a avisar.', 'Curiosidade: as barreiras não fazem parte da trajetória ideal.',
    'Essa volta foi tão suave que até os pneus pedem um autógrafo.', 'Lembrete: o carro anda mais depressa quando fica no asfalto.',
    'A equipa das boxes manda cumprimentos. E diz que está muito, muito aborrecida.', 'Não te preocupes com a diferença para o da frente. Está bem, preocupa-te um bocadinho.',
    'Pedi conselhos à estratégia. Disseram “anda mais depressa”. Génios.', 'Box, box! ...a brincar. Continua a atacar.'
  ]
},
es: {
  pre: 'Ingeniero: ', rc: 'Dirección de carrera / clima: ',
  noLaps: 'Aún sin vueltas rápidas – sal cuando estés listo.', clear: 'Vía libre. Límite de pit lane y luego ataca en la vuelta de salida.',
  sgDone: 'Stop-go cumplido. ¿Necesitas neumáticos? Vuelve a entrar.', tpDone: 'Sanción cumplida. Cambiando neumáticos.',
  inBox: 'En el box. {0}', inBoxDef: 'Pulsa L para ver vueltas, ↑ para salir de nuevo.', boxDebrief: 'Entra a boxes para el informe completo y la lista de vueltas.',
  noLapsHud: 'Aún sin vueltas. Sal y luego entra a boxes para el feedback.',
  tipQuali: 'Blandos en seco. Una vuelta limpia. El tráfico cuesta décimas.', tipPractice: 'Calienta los neumáticos en la vuelta de salida. Prueba Blando y Medio y compara el desgaste.',
  introPractice: 'Libres – en el garaje. ↑ para salir, L para tiempos y feedback. Entra a boxes cuando quieras.',
  introQuali: 'Clasificación – garaje. ↑ cuando estés listo. Blandos en seco. L = informe y vueltas.',
  introRace: 'Vuelta de formación – calienta los neumáticos y alinéate para la salida.', wx: ' Clima: {0}.',
  sgBox: 'Stop-go en nuestro box. 10 segundos, sin neumáticos, sin alerón.', dtGo: 'Drive-through. Límite de pit lane, sin parar.', dtServed: 'Drive-through cumplido. Ataca cuando esté libre.',
  timePenSet: '+{0}s. En la próxima parada el equipo espera ese tiempo antes de tocar el coche.',
  dtSet: 'Drive-through. Entra en boxes, no pares, sal del pit lane.', sgSet: 'Stop-go de 10s en nuestro garaje. Espera 10s – el equipo no puede tocar el coche.',
  fbNone: 'Entra a boxes cuando quieras un informe. L en el garaje muestra los tiempos.', fbDeleted: 'Vuelta anulada – límites de pista. Quédate dentro de la línea blanca.',
  fbPB: '¡Mejor marca personal! {0} con {1}.', fbClose: 'Cerca – {0} (+{1}s). Quedan pequeñas mejoras.', fbMid: '{0} (+{1}s sobre tu mejor). Revisa la velocidad a mitad de curva.',
  fbOff: '{0} está +{1}s fuera. ¿Tráfico o neumáticos fríos?', fbSector: ' El sector {0} pierde más.', fbSoft: ' Los blandos suelen ser más rápidos en clasificación.',
  fbWet: ' Pista mojada – intermedios o lluvia la próxima vez.', fbDry: ' Los slicks serán más rápidos ahora que está seco.',
  yellow: 'Banderas amarillas – levanta, sin adelantamientos. Preparan el safety car.', sc: 'Safety car – mantén la formación y la distancia, los neumáticos se enfriarán.',
  red: 'Bandera roja – reduce y ve al pit lane.', punc: 'Pinchazo confirmado – entra esta vuelta, ¡box box!',
  wetHeavy: 'Agua acumulada – estos slicks son peligrosos. Entra por neumáticos de lluvia.', wetLight: 'Pista mojada – intermedios o lluvia. Estás derrapando, entra cuando puedas.',
  dryWetTyre: 'Pista seca – los neumáticos de lluvia se sobrecalentarán. Entra por slicks.', fwDmg: 'Alerón delantero dañado – subviraje. Podemos cambiarlo en la próxima parada.',
  tyreDone: 'Neumáticos acabados – llega el precipicio. Entra por un juego nuevo.', tyreWear: 'Desgaste cerca del {0}% – planea parar en un par de vueltas.', tyreCliffWarn: '{0} cerca del cliff al {1}% – el ritmo caerá pronto.', tyreCliff: '{0} pasó el cliff ({1}%). Resbala – box esta vuelta.',
  tyreHot: 'Neumáticos sobrecalentados – menos carga a mitad de curva.', tyreCold: 'Neumáticos aún fríos – dales un par de curvas, no ataques todavía.',
  dmg: 'El daño del coche aumenta – evita pianos y contactos.', sgPend: 'Stop-go pendiente – para 10s en nuestro garaje. El equipo no puede tocar el coche.',
  dtPend: 'Drive-through pendiente – entra en boxes y pasa directo, sin parar.', tpPend: '+{0}s pendientes – en la próxima parada el equipo espera ese tiempo, o se suma al final.',
  tlWarn: 'Avisos de límites de pista – el próximo exceso son +5s.', twoLaps: 'Dos vueltas para el final – llévalo a casa, cuida los neumáticos.',
  lastLap: 'Última vuelta – ataca si tienes neumáticos, si no, modo seguro.', ersLow: 'ERS bajo – recarga en las rectas y guarda un disparo para la salida.',
  leading: 'Vas líder – limpio y ritmo constante.', drsClose: 'El coche de delante entrará pronto en zona DRS – no te despegues.', pPos: 'P{0} – ritmo bien. Vigilando clima y neumáticos.',
  jokes: [
    'Consejo rápido: el pedal de freno es el de la izquierda. Solo lo digo.', 'Dato curioso: las barreras no forman parte de la trazada ideal.',
    'Esa vuelta fue tan fina que hasta los neumáticos piden un autógrafo.', 'Recordatorio: el coche va más rápido si se queda en el asfalto.',
    'El equipo de boxes te saluda. Y dice que está muy, muy aburrido.', 'No te preocupes por la diferencia con el de delante. Bueno, un poquito.',
    'Pedí consejo a estrategia. Dijeron «ve más rápido». Genios.', '¡Box, box! ...es broma. Sigue empujando.'
  ]
},
fr: {
  pre: 'Ingénieur : ', rc: 'Direction de course / météo : ',
  noLaps: 'Pas encore de tour rapide – sors quand tu es prêt.', clear: 'Voie libre. Limiteur de pit lane, puis attaque au tour de sortie.',
  sgDone: 'Stop-go effectué. Besoin de pneus ? Rentre à nouveau.', tpDone: 'Pénalité purgée. Changement des pneus.',
  inBox: 'Au stand. {0}', inBoxDef: 'L pour les tours, ↑ pour ressortir.', boxDebrief: 'Rentre au stand pour le débrief complet et la liste des tours.',
  noLapsHud: 'Pas encore de tours. Sors, puis rentre pour le retour.',
  tipQuali: 'Tendres par temps sec. Un tour propre. Le trafic coûte des dixièmes.', tipPractice: 'Chauffe les pneus au tour de sortie. Essaie Tendre et Medium, compare l’usure.',
  introPractice: 'Essais libres – au garage. ↑ pour sortir, L pour les temps et le retour. Rentre quand tu veux.',
  introQuali: 'Qualifications – garage. ↑ quand tu es prêt. Tendres par temps sec. L = débrief et tours.',
  introRace: 'Tour de formation – chauffe les pneus, puis place-toi pour le départ.', wx: ' Météo : {0}.',
  sgBox: 'Stop-go à notre stand. 10 secondes, pas de pneus, pas d’aile.', dtGo: 'Drive-through. Limiteur de pit lane, sans t’arrêter.', dtServed: 'Drive-through effectué. Attaque dès que c’est libre.',
  timePenSet: '+{0}s. Au prochain arrêt, l’équipe attend ce temps avant de toucher la voiture.',
  dtSet: 'Drive-through. Entre aux stands, ne t’arrête pas, ressors de la voie.', sgSet: 'Stop-go de 10s à notre garage. Attends 10s – l’équipe ne doit pas toucher la voiture.',
  fbNone: 'Rentre quand tu veux un débrief. L au garage donne les temps.', fbDeleted: 'Tour annulé – limites de piste. Reste dans la ligne blanche.',
  fbPB: 'Record personnel ! {0} en {1}.', fbClose: 'Proche – {0} (+{1}s). Il reste de petits gains.', fbMid: '{0} (+{1}s du record). Vérifie la vitesse en milieu de virage.',
  fbOff: '{0} est à +{1}s. Trafic ou pneus froids ?', fbSector: ' Le secteur {0} coûte le plus.', fbSoft: ' Les tendres sont souvent plus rapides en qualifs.',
  fbWet: ' Piste mouillée – intermédiaires ou pluie la prochaine fois.', fbDry: ' Les slicks seront plus rapides maintenant que c’est sec.',
  yellow: 'Drapeaux jaunes – lève le pied, pas de dépassement. La voiture de sécurité se prépare.', sc: 'Voiture de sécurité – reste en formation, garde l’écart, les pneus vont refroidir.',
  red: 'Drapeau rouge – ralentis et rejoins la voie des stands.', punc: 'Crevaison confirmée – rentre ce tour, box box !',
  wetHeavy: 'Eau stagnante – ces slicks sont dangereux. Rentre pour des pneus pluie.', wetLight: 'Piste mouillée – intermédiaires ou pluie. Tu glisses, rentre dès que possible.',
  dryWetTyre: 'Piste sèche – les pneus pluie vont surchauffer. Rentre pour des slicks.', fwDmg: 'Aileron avant endommagé – sous-virage. On le change au prochain arrêt.',
  tyreDone: 'Pneus finis – la falaise arrive. Rentre pour un train neuf.', tyreWear: 'Usure d’environ {0}% – prévois un arrêt dans quelques tours.',
  tyreHot: 'Pneus en surchauffe – moins de charge en milieu de virage.', tyreCold: 'Pneus encore froids – laisse-leur quelques virages, n’attaque pas encore.',
  dmg: 'Les dégâts s’accumulent – évite les vibreurs et les contacts.', sgPend: 'Stop-go en attente – arrêt de 10s à notre garage. L’équipe ne touche pas la voiture.',
  dtPend: 'Drive-through en attente – passe par les stands sans t’arrêter.', tpPend: '+{0}s en attente – au prochain arrêt l’équipe attend ce temps, sinon ajouté à l’arrivée.',
  tlWarn: 'Avertissements limites de piste – le prochain dépassement vaut +5s.', twoLaps: 'Deux tours restants – ramène-la, gère les pneus.',
  lastLap: 'Dernier tour – attaque si les pneus tiennent, sinon mode prudent.', ersLow: 'ERS bas – récupère dans les lignes droites, garde un boost pour la sortie.',
  leading: 'Tu mènes – reste propre, rythme régulier.', drsClose: 'La voiture devant sera bientôt à portée du DRS – reste proche.', pPos: 'P{0} – rythme correct. Je surveille météo et pneus.',
  jokes: [
    'Petit conseil : la pédale de frein, c’est celle de gauche. Je dis ça, je dis rien.', 'Info utile : les barrières ne font pas partie de la trajectoire idéale.',
    'Ce tour était si fluide que même les pneus veulent un autographe.', 'Rappel : la voiture va plus vite quand elle reste sur l’asphalte.',
    'L’équipe des stands te passe le bonjour. Et dit qu’elle s’ennuie énormément.', 'Ne t’inquiète pas de l’écart avec la voiture devant. Bon, un peu quand même.',
    'J’ai demandé conseil à la stratégie. Réponse : « roule plus vite ». Des génies.', 'Box, box ! ...je plaisante. Continue d’attaquer.'
  ]
},
it: {
  pre: 'Ingegnere: ', rc: 'Direzione gara / meteo: ',
  noLaps: 'Ancora nessun giro veloce – esci quando sei pronto.', clear: 'Via libera. Limitatore in pit lane, poi spingi nel giro di uscita.',
  sgDone: 'Stop-go scontato. Servono gomme? Rientra ancora.', tpDone: 'Penalità scontata. Cambio gomme.',
  inBox: 'Ai box. {0}', inBoxDef: 'Premi L per i giri, ↑ per uscire di nuovo.', boxDebrief: 'Rientra ai box per il debrief completo e la lista giri.',
  noLapsHud: 'Ancora nessun giro. Esci, poi rientra per il feedback.',
  tipQuali: 'Soft sull’asciutto. Un solo giro pulito. Il traffico costa decimi.', tipPractice: 'Scalda le gomme nel giro di uscita. Prova Soft e Medie e confronta l’usura.',
  introPractice: 'Prove libere – nel garage. ↑ per uscire, L per tempi e feedback. Rientra quando vuoi.',
  introQuali: 'Qualifiche – garage. ↑ quando sei pronto. Soft sull’asciutto. L = debrief e giri.',
  introRace: 'Giro di formazione – scalda le gomme e schierati per la partenza.', wx: ' Meteo: {0}.',
  sgBox: 'Stop-go al nostro box. 10 secondi, niente gomme, niente ala.', dtGo: 'Drive-through. Limitatore in pit lane, senza fermarti.', dtServed: 'Drive-through scontato. Spingi appena libero.',
  timePenSet: '+{0}s. Al prossimo pit stop la squadra aspetta questo tempo prima di toccare l’auto.',
  dtSet: 'Drive-through. Entra ai box, non fermarti, esci dalla corsia.', sgSet: 'Stop-go di 10s al nostro garage. Resta fermo 10s – la squadra non può toccare l’auto.',
  fbNone: 'Rientra quando vuoi un debrief. L nel garage mostra i tempi.', fbDeleted: 'Giro cancellato – limiti pista. Resta dentro la linea bianca.',
  fbPB: 'Primato personale! {0} su {1}.', fbClose: 'Vicino – {0} (+{1}s). Restano piccoli margini.', fbMid: '{0} (+{1}s dal PB). Controlla la velocità a metà curva.',
  fbOff: '{0} è a +{1}s. Traffico o gomme fredde?', fbSector: ' Il settore {0} costa di più.', fbSoft: ' Le soft di solito sono più veloci in qualifica.',
  fbWet: ' Pista bagnata – intermedie o rain la prossima volta.', fbDry: ' Le slick saranno più veloci ora che è asciutto.',
  yellow: 'Bandiere gialle – alza il piede, niente sorpassi. Prepariamo la safety car.', sc: 'Safety car – resta in fila, tieni il distacco, le gomme si raffredderanno.',
  red: 'Bandiera rossa – rallenta e vai in pit lane.', punc: 'Foratura confermata – rientra questo giro, box box!',
  wetHeavy: 'Acqua stagnante – queste slick sono pericolose. Rientra per le rain.', wetLight: 'Pista bagnata – intermedie o rain. Stai scivolando, rientra appena puoi.',
  dryWetTyre: 'Pista asciutta – le rain si surriscaldano. Rientra per le slick.', fwDmg: 'Ala anteriore danneggiata – sottosterzo. La cambiamo al prossimo stop.',
  tyreDone: 'Gomme finite – arriva il crollo. Rientra per un set nuovo.', tyreWear: 'Usura intorno al {0}% – pianifica una sosta nei prossimi giri.',
  tyreHot: 'Gomme in surriscaldamento – meno carico a metà curva.', tyreCold: 'Gomme ancora fredde – dagli un paio di curve, non spingere ancora.',
  dmg: 'I danni aumentano – evita cordoli e contatti.', sgPend: 'Stop-go in sospeso – fermati 10s al nostro garage. La squadra non può toccare l’auto.',
  dtPend: 'Drive-through in sospeso – entra ai box e passa dritto, senza fermarti.', tpPend: '+{0}s in sospeso – al prossimo stop la squadra aspetta, altrimenti si aggiunge al traguardo.',
  tlWarn: 'Avvisi limiti pista – la prossima infrazione vale +5s.', twoLaps: 'Mancano due giri – portala a casa, gestisci le gomme.',
  lastLap: 'Ultimo giro – spingi se hai gomme, altrimenti modalità sicura.', ersLow: 'ERS basso – recupera nei rettilinei, tieni un colpo per l’uscita.',
  leading: 'Sei in testa – pulito, ritmo costante.', drsClose: 'L’auto davanti sarà presto in zona DRS – resta vicino.', pPos: 'P{0} – ritmo buono. Controllo meteo e gomme.',
  jokes: [
    'Consiglio rapido: il pedale del freno è quello a sinistra. Così, per dire.', 'Curiosità: i muri non fanno parte della traiettoria ideale.',
    'Che giro fluido: perfino le gomme chiedono l’autografo.', 'Promemoria: l’auto va più forte se resta sull’asfalto.',
    'I ragazzi dei box ti salutano. E dicono che si annoiano da morire.', 'Non preoccuparti del distacco da quello davanti. Va bene, un pochino sì.',
    'Ho chiesto un consiglio alla strategia. Hanno detto «vai più forte». Geni.', 'Box, box! ...scherzo. Continua a spingere.'
  ]
},
ru: {
  pre: 'Инженер: ', rc: 'Директор гонки / погода: ',
  noLaps: 'Быстрых кругов пока нет – выезжай, когда готов.', clear: 'Путь свободен. Ограничитель в пит-лейне, затем атакуй на круге выезда.',
  sgDone: 'Стоп-энд-гоу отбыт. Нужны шины? Заезжай ещё раз.', tpDone: 'Штраф отбыт. Меняем шины.',
  inBox: 'В боксе. {0}', inBoxDef: 'L – круги, ↑ – выехать снова.', boxDebrief: 'Заезжай в боксы за полным разбором и списком кругов.',
  noLapsHud: 'Кругов пока нет. Выезжай, потом заезжай за разбором.',
  tipQuali: 'Софт на сухой. Один чистый круг. Трафик стоит десятых.', tipPractice: 'Прогрей шины на круге выезда. Попробуй софт и медиум, сравни износ.',
  introPractice: 'Практика – в гараже. ↑ выехать, L – время и разбор. Заезжай в боксы в любой момент.',
  introQuali: 'Квалификация – гараж. ↑, когда готов. Софт на сухой. L = разбор и круги.',
  introRace: 'Прогревочный круг – прогрей шины и встань на стартовую решётку.', wx: ' Погода: {0}.',
  sgSet: 'Стоп-энд-гоу 10 с в нашем гараже. Стой 10 с – механики не трогают машину.',
  sgBox: 'Стоп-энд-гоу у нашего бокса. 10 секунд, без шин и крыла.', dtGo: 'Проезд по пит-лейну. Ограничитель, без остановки.', dtServed: 'Проезд отбыт. Атакуй, как освободишься.',
  timePenSet: '+{0} с. На следующем пит-стопе команда ждёт это время, прежде чем трогать машину.',
  dtSet: 'Проезд по пит-лейну. Заезжай в боксы, не останавливайся, выезжай.',
  fbNone: 'Заезжай, когда нужен разбор. L в гараже покажет время кругов.', fbDeleted: 'Круг аннулирован – выход за пределы трассы. Держись внутри белой линии.',
  fbPB: 'Личный рекорд! {0} на {1}.', fbClose: 'Близко – {0} (+{1} с). Остались мелочи.', fbMid: '{0} (+{1} с к рекорду). Проверь скорость в середине поворота.',
  fbOff: '{0} – это +{1} с. Трафик или холодные шины?', fbSector: ' Больше всего теряешь в секторе {0}.', fbSoft: ' В квалификации софт обычно быстрее.',
  fbWet: ' Трасса мокрая – в следующий раз инты или дождевые.', fbDry: ' Слики теперь будут быстрее – трасса высохла.',
  yellow: 'Жёлтые флаги – сбрось газ, без обгонов. Готовят сейфти-кар.', sc: 'Сейфти-кар – держи строй и дистанцию, шины остынут.',
  red: 'Красный флаг – сбавь скорость и езжай в пит-лейн.', punc: 'Прокол подтверждён – заезжай на этом круге, box box!',
  wetHeavy: 'Стоячая вода – слики опасны. Заезжай за дождевыми.', wetLight: 'Трасса мокрая – инты или дождевые. Тебя сносит, заезжай, как сможешь.',
  dryWetTyre: 'Трасса сухая – дождевые перегреются. Заезжай за сликами.', fwDmg: 'Переднее крыло повреждено – недостаточная поворачиваемость. Заменим на следующем стопе.',
  tyreDone: 'Шины закончились – скоро обрыв. Заезжай за новым комплектом.', tyreWear: 'Износ около {0}% – планируй стоп в ближайшие круги.',
  tyreHot: 'Шины перегреваются – меньше нагрузки в середине поворота.', tyreCold: 'Шины ещё холодные – дай им пару поворотов, пока не атакуй.',
  dmg: 'Повреждения растут – избегай поребриков и контактов.', sgPend: 'Стоп-энд-гоу в ожидании – стоп 10 с в нашем гараже. Механики не трогают машину.',
  dtPend: 'Проезд по пит-лейну в ожидании – заезжай и проезжай без остановки.', tpPend: '+{0} с в ожидании – на следующем стопе команда ждёт, иначе прибавится на финише.',
  tlWarn: 'Предупреждения за пределы трассы – следующее нарушение даст +5 с.', twoLaps: 'Два круга до финиша – довези машину, береги шины.',
  lastLap: 'Последний круг – жми, если шины живы, иначе безопасный режим.', ersLow: 'ERS на исходе – рекуперируй на прямых, оставь заряд на выход.',
  leading: 'Ты лидируешь – чисто и ровный темп.', drsClose: 'Машина впереди скоро будет в зоне DRS – держись рядом.', pPos: 'P{0} – темп нормальный. Слежу за погодой и шинами.',
  jokes: [
    'Быстрый совет: педаль тормоза – левая. Просто к слову.', 'Интересный факт: отбойники не входят в идеальную траекторию.',
    'Круг был такой гладкий, что даже шины просят автограф.', 'Напоминаю: машина едет быстрее, когда остаётся на асфальте.',
    'Механики передают привет. И говорят, что им ужасно скучно.', 'Не переживай из-за отрыва от машины впереди. Ладно, чуть-чуть переживай.',
    'Спросил стратегов. Сказали: «езжай быстрее». Гении.', 'Box, box! ...шучу. Продолжай давить.'
  ]
}
};

function et(key, ...a) {
  const L = ENGL[currentLanguage] || ENGL.en;
  const s = L[key] != null ? L[key] : (ENGL.en[key] != null ? ENGL.en[key] : key);
  return String(s).replace(/\{(\d)\}/g, (_, i) => a[+i]);
}
// Say a localized engineer line
function engSay(key, ...a) { eng(et('pre') + et(key, ...a)); }
// Occasional joke (never the same one twice in a row)
function engJoke() {
  const J = (ENGL[currentLanguage] || ENGL.en).jokes;
  let k; do { k = Math.random() * J.length | 0; } while (k === R.lastJoke && J.length > 1);
  R.lastJoke = k;
  return J[k];
}

// Extra menu strings
Object.assign(I18N.en, { playerNumber: 'Your car number (1–99)', difficulty: 'AI difficulty', diffEasy: 'Easy', diffNormal: 'Normal', diffHard: 'Hard', diffPro: 'Pro' });
Object.assign(I18N.pt, { playerNumber: 'Número do teu carro (1–99)', difficulty: 'Dificuldade da IA', diffEasy: 'Fácil', diffNormal: 'Normal', diffHard: 'Difícil', diffPro: 'Profissional' });
Object.assign(I18N.es, { playerNumber: 'Número de tu coche (1–99)', difficulty: 'Dificultad de la IA', diffEasy: 'Fácil', diffNormal: 'Normal', diffHard: 'Difícil', diffPro: 'Profesional' });
Object.assign(I18N.fr, { playerNumber: 'Numéro de ta voiture (1–99)', difficulty: 'Difficulté de l’IA', diffEasy: 'Facile', diffNormal: 'Normal', diffHard: 'Difficile', diffPro: 'Pro' });
Object.assign(I18N.it, { playerNumber: 'Numero della tua auto (1–99)', difficulty: 'Difficoltà IA', diffEasy: 'Facile', diffNormal: 'Normale', diffHard: 'Difficile', diffPro: 'Pro' });
Object.assign(I18N.ru, { playerNumber: 'Номер твоей машины (1–99)', difficulty: 'Сложность ИИ', diffEasy: 'Лёгкая', diffNormal: 'Нормальная', diffHard: 'Сложная', diffPro: 'Профи' });

// AI difficulty: pace multiplier + how aggressively the AI attacks / defends
const DIFFS = [
  { k: 'diffEasy',   pace: 0.96, agg: 0.80 },
  { k: 'diffNormal', pace: 1.00, agg: 1.05 },
  { k: 'diffHard',   pace: 1.01, agg: 1.15 },
  { k: 'diffPro',    pace: 1.02, agg: 1.25 }
];
let AI_DIFF = (() => { const v = +localStorage.getItem('pitwall-ai-diff'); return v >= 0 && v < DIFFS.length && localStorage.getItem('pitwall-ai-diff') != null ? v : 1; })();
weekend.num = +localStorage.getItem('pitwall-number') || 0;   // 0 = use the seat's default number
