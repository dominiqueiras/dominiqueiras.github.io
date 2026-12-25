/* Mapa do corpo: contorno e regiões, em centímetros, para um corpo de 1,70 m. */
{
const meio = [[0,0],[4.6,.9],[7,5],[7.4,10],[6.7,15],[5,19.6],[5.1,23],[6,26],[10,28.4],[16,30],[20.4,33],[22.6,38],[23.4,45],[24.4,53],[26,60],[28.2,67],[29.6,76],[31,84],[33.4,88],[35.4,94],[35,100],[33.2,104.6],[31,104],[30,98],[28.6,96.5],[27.6,91],[27.6,86],[25.2,78],[22.8,70],[21,62],[19.4,54],[17.8,47],[16.6,42],[15.8,48],[14.6,56],[13.6,63],[13.9,69],[15.8,76],[17.4,84],[17.9,93],[17,105],[15,116],[13.6,123],[13.9,130],[14,137],[12.5,147],[10.4,156],[9.7,161],[11,165],[14,168.4],[13.2,170.2],[8,170.4],[5,168.6],[4.3,162],[4.6,154],[3.6,145],[3.2,136],[4.1,125],[3.4,113],[2,100],[.9,89],[0,86.5]];
const curva = p => {
  const g = i => p[Math.max(0, Math.min(p.length - 1, i))]; let d = '';
  for (let i = 0; i < p.length - 1; i++) { const [a, b, c, e] = [g(i-1), g(i), g(i+1), g(i+2)]; d += `C${[b[0]+(c[0]-a[0])/6, b[1]+(c[1]-a[1])/6, c[0]-(e[0]-b[0])/6, c[1]-(e[1]-b[1])/6, c[0], c[1]].map(n => n.toFixed(2))}` }
  return d;
};
const contorno = `M0 0${curva(meio)}${curva(meio.map(([x, y]) => [-x, y]).reverse())}Z`;
const REG = [
 {id:'pescoco',nome:'Pescoço',v:'frente',z:[[-3.4,20],[3.4,20],[3.4,28.6],[-3.4,28.6]],c:[0,24.4],r:0,max:7,j:44,formatos:['compacta','horizontal'],t:'Área pequena e sempre à vista. Peças simples continuam legíveis.'},
 {id:'pescocolado',nome:'Lateral do pescoço',v:'frente',z:[[3.4,18],[10,18],[10,28.6],[3.4,28.6]],e:1,c:[4.4,24],r:0,max:9,j:44,formatos:['compacta','vertical'],t:'Fica à vista o tempo todo. Peças pequenas e verticais seguem a linha do pescoço.'},
 {id:'peito',nome:'Peito',v:'frente',z:[[-14,34.5],[14,34.5],[16.6,43],[15.7,48],[-15.7,48],[-16.6,43]],c:[0,40],r:0,max:24,j:62,formatos:['horizontal','grande'],t:'A largura favorece desenhos simétricos, centrados no osso do peito.'},
 {id:'clavicula',nome:'Clavícula',v:'frente',z:[[0,28.6],[17,28.6],[17,34.5],[0,34.5]],e:1,c:[9,32],r:0,max:16,j:48,formatos:['horizontal','compacta'],t:'Acompanha o osso. Ramos, frases e peças largas e baixas funcionam bem.'},
 {id:'ombro',nome:'Ombro',v:'frente',z:[[14,27],[30,27],[30,45],[17,45],[16.6,43]],e:1,c:[19.6,37],r:0,max:11,j:46,formatos:['compacta','grande'],t:'A curva arredondada recebe bem formas circulares.'},
 {id:'braco',nome:'Braço',v:'frente',z:[[21.4,45],[34,45],[34,63],[22.6,63]],e:1,c:[21.6,54],r:-10,max:17,j:50,formatos:['vertical','compacta'],t:'Peças verticais seguem o músculo e aparecem inteiras de lado.'},
 {id:'bracodentro',nome:'Braço por dentro',v:'frente',z:[[16,45],[21.4,45],[22.6,63],[17,63]],e:1,c:[19.4,54],r:-10,max:17,j:50,formatos:['vertical','compacta'],t:'Área mais escondida, de pele macia. Peças verticais aparecem ao abrir o braço.'},
 {id:'antebraco',nome:'Antebraço',v:'frente',z:[[18,63],[36,63],[36,82],[20,82]],e:1,c:[26.8,74.5],r:-14,max:22,j:50,formatos:['vertical','horizontal'],t:'Plano e fácil de ver. Desenhos alongados acompanham a direção do braço.'},
 {id:'pulso',nome:'Pulso',v:'frente',z:[[20,82],[37,82],[37,88],[20,88]],e:1,c:[29.4,84.6],r:-14,max:9,j:40,formatos:['compacta','horizontal'],t:'Pequeno e curvo. Traço simples e poucos detalhes continuam legíveis.'},
 {id:'mao',nome:'Mão',v:'frente',z:[[20,86.5],[40,86.5],[40,107],[20,107]],e:1,c:[31.4,93],r:-14,max:7,j:40,formatos:['compacta'],t:'Pele fina e de muito uso. Converse com o Gustavo sobre retoque e envelhecimento do traço.'},
 {id:'costela',nome:'Costela',v:'frente',z:[[7,48],[17,48],[18,67],[7,67]],e:1,c:[10.8,57.5],r:0,max:19,j:52,formatos:['vertical','horizontal'],t:'Lateral comprida: funciona com ramos, frases e peças que descem pelo tronco.'},
 {id:'barriga',nome:'Barriga',v:'frente',z:[[-7,48],[7,48],[7,67],[18,67],[18,80],[-18,80],[-18,67],[-7,67]],c:[0,64],r:0,max:20,j:58,formatos:['compacta','grande'],t:'A pele se move bastante. Formas simples perdem menos com a mudança.'},
 {id:'coxa',nome:'Coxa',v:'frente',z:[[0,86],[13,83],[13,117],[0,117]],e:1,c:[10,101],r:2,max:30,j:62,formatos:['grande','vertical'],t:'Uma das maiores áreas do corpo. Comporta detalhe e composição.'},
 {id:'coxalado',nome:'Lateral da coxa',v:'frente',z:[[13,83],[21,83],[21,117],[13,117]],e:1,c:[14.4,103],r:2,max:24,j:62,formatos:['vertical','grande'],t:'Comprida e pouco curva. Recebe bem peças altas.'},
 {id:'joelho',nome:'Joelho',v:'frente',z:[[0,117],[18,117],[18,130],[0,130]],e:1,c:[9,123.5],r:0,max:14,j:46,formatos:['compacta'],t:'A pele dobra o tempo todo. Desenhos circulares se encaixam na forma. Converse com o Gustavo sobre retoque.'},
 {id:'canela',nome:'Canela',v:'frente',z:[[0,130],[17,130],[17,160],[0,160]],e:1,c:[8.6,142],r:3,max:26,j:54,formatos:['vertical'],t:'Estreita e comprida. O desenho vertical usa bem o osso como eixo.'},
 {id:'pe',nome:'Pé',v:'frente',z:[[0,160],[17,160],[17,172],[0,172]],e:1,c:[8.6,165],r:0,max:7,j:38,formatos:['compacta'],t:'Atrito com sapato pede atenção. Confirme cuidado e retoque com o Gustavo.'},
 {id:'nuca',nome:'Nuca',v:'costas',z:[[-9,17],[9,17],[9,28.6],[-9,28.6]],c:[0,23.6],r:0,max:7,j:44,formatos:['compacta','vertical'],t:'Peça pequena no centro, alinhada com a coluna.'},
 {id:'costas',nome:'Costas',v:'costas',z:[[-14,28.6],[14,28.6],[16.6,43],[15,60],[-15,60],[-16.6,43]],c:[0,43.5],r:0,max:28,j:66,formatos:['grande','horizontal','vertical'],t:'A maior superfície plana. Recebe composições grandes e peças na linha da coluna.'},
 {id:'ombrotras',nome:'Atrás do ombro',v:'costas',z:[[14,27],[30,27],[30,45],[17,45],[16.6,43]],e:1,c:[19.4,38],r:0,max:14,j:48,formatos:['compacta','grande'],t:'Larga e firme. Comporta peças redondas que descem para o braço.'},
 {id:'triceps',nome:'Atrás do braço',v:'costas',z:[[17,45],[32,45],[32,59],[18,59]],e:1,c:[21.4,53],r:-10,max:20,j:50,formatos:['vertical','compacta'],t:'A parte de trás, do ombro ao cotovelo. Desenhos verticais seguem o músculo.'},
 {id:'cotovelo',nome:'Cotovelo',v:'costas',z:[[18,59],[34,59],[34,67],[18,67]],e:1,c:[23.6,63],r:-12,max:12,j:42,formatos:['compacta'],t:'A pele dobra e engrossa. Formas circulares funcionam melhor. Converse com o Gustavo sobre retoque.'},
 {id:'antebracotras',nome:'Atrás do antebraço',v:'costas',z:[[18,67],[37,67],[37,87],[20,87]],e:1,c:[27.2,76],r:-14,max:22,j:50,formatos:['vertical','horizontal'],t:'O lado de fora, do cotovelo ao pulso. Peças alongadas acompanham o braço.'},
 {id:'lombar',nome:'Lombar',v:'costas',z:[[-15,60],[15,60],[17,77],[-17,77]],c:[0,68.5],r:0,max:22,j:54,formatos:['horizontal'],t:'Faixas e peças largas acompanham a curva da cintura.'},
 {id:'coxatras',nome:'Atrás da coxa',v:'costas',z:[[0,88],[20,84],[20,124],[0,124]],e:1,c:[10,105],r:2,max:30,j:62,formatos:['grande','vertical'],t:'Área grande, que comporta composição e detalhe.'},
 {id:'panturrilha',nome:'Panturrilha',v:'costas',z:[[0,126],[17,126],[17,158],[0,158]],e:1,c:[8.8,139],r:3,max:22,j:52,formatos:['vertical','compacta'],t:'O volume do músculo valoriza desenhos centrados.'}
];

/* Largura visível de cada região, para a arte não sair cortada. */
const LARG = {pescoco:10,peito:27,ombro:9,braco:8,antebraco:8,mao:7,costela:10,barriga:26,coxa:14,canela:9,pe:7,nuca:9,costas:28,lombar:26,panturrilha:10,pescocolado:6,clavicula:16,bracodentro:7,pulso:7,coxalado:10,joelho:11,ombrotras:11,triceps:8,cotovelo:8,antebracotras:8,coxatras:14};
REG.forEach(r => r.larg = LARG[r.id]);
/* Manequim 3D. Para desligar e voltar à silhueta, troque ligado para false. */
const TRES = {ligado: true, pasta: 'corpo3d/',
  corpos: [['a', 'Ombros largos, 1,75 m'], ['b', 'Quadril largo, 1,65 m']],
  tons: [['Muito claro', [.86, .69, .59]], ['Claro', [.8, .61, .5]], ['Médio', [.66, .48, .38]], ['Escuro', [.48, .335, .26]], ['Muito escuro', [.31, .215, .175]]]};
/* Desenho do próprio cliente. Para desligar e manter só o mural, troque ligado para false. */
const PROPRIA = {ligado: true, pasta: 'minha-arte/'};
/* Foto do corpo do cliente. Para desligar e manter o manequim, troque ligado para false. */
const FOTO = {ligado: true, pasta: 'minha-foto/'};
/* Artes de exemplo no mural, só para prévia. Desligado, o site ignora os exemplos do catálogo e, sem flash real, sai sem mural. */
const MURAL = {exemplos: false};
window.CORPO = {contorno, REG, TRES, PROPRIA, FOTO, MURAL};
}
