(function () {
  "use strict";
  window.DIFFICULTIES = {
    easy: { id: "easy", label: "LEHKÁ 🌤", decay: 1.55, creak: 0.25, noise: 1, light: true, lightSize: 170, time: 1 },
    hard: { id: "hard", label: "TĚŽKÁ 🌙", decay: 0.9, creak: 0.45, noise: 1.15, light: true, lightSize: 118, time: 0.86 },
    ninja: { id: "ninja", label: "NINJA 🥷", decay: 0.55, creak: 0.6, noise: 1.5, light: false, lightSize: 0, time: 0.72 }
  };

  window.LEVELS = [
    { id: 1, title: "🌙 Probuzení v pokoji", bg: "bg_bedroom.jpg", minutes: 18,
      intro: "Zapomněla jsi nakoupit! V pokoji je skoro tma, rodina spí a ty musíš najít pět věcí bez rámusu.",
      kind: "bedroom" },
    { id: 2, title: "🥷 Ninja na schodech", bg: "bg_stairs.jpg", minutes: 16,
      intro: "Deset schodů mezi tebou a svobodou. Některé vržou, některé mlčí jako plyšák.",
      kind: "stairs" },
    { id: 3, title: "👟 Boty potichu", bg: "bg_hall.jpg", minutes: 12,
      intro: "V předsíni čeká hromada bot. Najdi svou levou i pravou, ale nepřestav celý botník.",
      kind: "shoes" },
    { id: 4, title: "🚗 Klíče od auta", bg: "bg_living.jpg", minutes: 15,
      intro: "Klíče od auta se někam schovaly. Prohledej obývák a pak otevři dveře bez vrzání.",
      kind: "keys" },
    { id: 5, title: "🌲 Útěk od chaty", bg: "bg_yard.jpg", minutes: 18,
      intro: "Od verandy k autu vede minové pole větví, kořenů a jedné zákeřné popelnice.",
      kind: "yard" },
    { id: 6, title: "🚙 Cesta do Rožnova", bg: "bg_road.jpg", minutes: 58,
      intro: "Noční silnice, srnky, díry a radar. Dojeď do Rožnova, natankuj a nerozbij auto.",
      kind: "drive", mode: "night" },
    { id: 7, title: "🛒 Nákup ve dvě ráno", bg: "bg_shop.jpg", minutes: 34,
      intro: "Obchod ještě žije. Vezmi přesně nákup ze seznamu, vrať omyly a zvládni pokladnu.",
      kind: "shop" },
    { id: 8, title: "🚗 Rychle zpátky", bg: "bg_dawn.jpg", minutes: 53,
      intro: "Ranní mlha houstne a budík se blíží. Vrať se k chatě před půl šestou.",
      kind: "drive", mode: "dawn" },
    { id: 9, title: "🥷 Tajný návrat", bg: "bg_yard.jpg", minutes: 22,
      intro: "Všechno musí zpátky přesně tak, jak bylo. Rychlé volby, tiché ruce, žádná panika.",
      kind: "return" },
    { id: 10, title: "🛏️ Zpátky do postele", bg: "bg_bedroom.jpg", minutes: 14,
      intro: "Poslední úklid, nákup do kuchyně a šup pod peřinu. V 06:00 zazvoní budík.",
      kind: "finale" }
  ];
}());
