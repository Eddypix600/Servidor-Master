// Dimensões e silhuetas independentes do renderizador; trânsito e apresentação partilham comprimento.
export const CAR_DESIGNS={
 carroca:{body:'sedan',length:4,width:2,height:1.58,cabin:.82,roof:.66,grade:0,finish:'Pintura gasta, remendos e jantes de aço'},
 furgao:{body:'van',length:4.5,width:2.1,height:2.25,cabin:1.25,roof:1.1,grade:0,finish:'Chapa envelhecida, painéis de carga e para-choques de trabalho'},
 hatch:{body:'hatch',length:3.65,width:1.95,height:1.58,cabin:.95,roof:.75,grade:1,finish:'Pintura simples, plásticos escuros e rodas compactas'},
 sedan:{body:'sedan',length:4.3,width:2.03,height:1.58,cabin:.9,roof:.65,grade:2,finish:'Pintura acetinada, frisos e jantes trabalhadas'},
 pickup:{body:'pickup',length:4.5,width:2.14,height:1.92,cabin:.95,roof:.8,grade:2,finish:'Caixa aberta, proteções e pneus de trabalho'},
 suv:{body:'suv',length:4.2,width:2.15,height:1.9,cabin:1.1,roof:.85,grade:2,finish:'Pintura cuidada, cavas escuras e barras de tejadilho'},
 jipe:{body:'jeep',length:4.05,width:2.18,height:1.98,cabin:1.05,roof:.85,grade:2,finish:'Pintura robusta, grelha vertical, roda suplente e pneus largos'},
 coupe:{body:'coupe',length:4.2,width:2.03,height:1.48,cabin:.76,roof:.55,grade:3,finish:'Carroçaria lisa, grelha fechada e iluminação fina'},
 sport:{body:'sport',length:4.35,width:2.14,height:1.38,cabin:.72,roof:.5,grade:3,finish:'Capô baixo, tomadas de ar, jantes desportivas e aileron'},
 gt:{body:'gt',length:4.5,width:2.18,height:1.35,cabin:.72,roof:.48,grade:4,finish:'Faixas técnicas, difusor e assinatura luminosa violeta'},
 eletrico:{body:'electric',length:4.45,width:2.12,height:1.48,cabin:.82,roof:.58,grade:4,finish:'Perfil aerodinâmico, teto panorâmico e rodas carenadas'},
 hiper:{body:'hyper',length:4.55,width:2.2,height:1.3,cabin:.68,roof:.44,grade:4,finish:'Carroçaria larga, detalhes tipo carbono e asa traseira'},
 bus:{body:'bus',length:8,width:2.2,height:3,cabin:1.8,roof:1.3,grade:1,finish:'Autocarro urbano com faixa e janelas laterais'}
};
export function npcCarModel(city,i){if(i%9===4)return 'bus';if(i%7===3)return 'sedan';const stock={caos:['carroca','hatch','furgao','sedan'],porto:['hatch','sedan','pickup','furgao'],serra:['pickup','jipe','suv','hatch'],neon:['coupe','sport','gt','eletrico','sedan','hiper']}[city]??['hatch'];return stock[(i*7+Math.floor(i/3))%stock.length];}
