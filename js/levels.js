(function (root) {
  "use strict";
  const difficulties = {
    easy: {
      label: "Pohodář",
      detail: "Více času, méně hluku",
      decay: 3,
      noise: 0.8,
      window: 0.32,
      shop: 120,
      drive: 34,
    },
    hard: {
      label: "Noční host",
      detail: "Každý krok se počítá",
      decay: 1.6,
      noise: 1,
      window: 0.24,
      shop: 95,
      drive: 38,
    },
    ninja: {
      label: "Ninja",
      detail: "Bez baterky. Jen ty a tma.",
      decay: 0.8,
      noise: 1.35,
      window: 0.18,
      shop: 75,
      drive: 42,
    },
  };
  const levels = [
    {
      title: "Než vyrazíš",
      place: "POKOJ V PODKROVÍ",
      kind: "search",
      image: "cottage-floor",
      duration: 18,
      intro:
        "Je půlnoc. A snídaně nikde. Najdi baterku, klíč, oblečení, telefon a batoh. Všichni ostatní spí.",
      hint: "Ťukni na věc a dojdi pro ni. Na vrzající prkna opatrně.",
    },
    {
      title: "Každý schod slyší",
      place: "STARÉ SCHODIŠTĚ",
      kind: "stairs",
      image: "cottage-floor",
      duration: 16,
      intro:
        "Dole už čeká svoboda. Jen deset starých schodů má jiný názor. Našlapuj, když je ručička v zeleném poli.",
      hint: "Počkej na zelené pole a stiskni Krok. Mezi kroky můžeš odpočívat.",
    },
    {
      title: "Kde mám druhou?",
      place: "PŘEDSÍŇ",
      kind: "shoes",
      image: "cottage-floor",
      duration: 12,
      intro:
        "Zapamatuj si botník. Potom najdi dvě svoje modré tenisky. Vždy otoč dvě karty; jiné páry tu nech.",
      hint: "Najdi dvě modré tenisky. Špatná dvojice trochu zarachotí.",
    },
    {
      title: "Klíče. A žádný rámus.",
      place: "OBÝVÁK",
      kind: "keys",
      image: "cottage-floor",
      duration: 15,
      intro:
        "Prohledej pokoj. Tlačítko drž, dokud kruh není plný. Místo s klíči si zapamatuj — při návratu je musíš vrátit.",
      hint: "Drž místo 1,2 sekundy. Předčasné puštění udělá hluk.",
    },
    {
      title: "Po špičkách zahradou",
      place: "ZA CHATOU",
      kind: "yard",
      image: "midnight-cottage",
      duration: 18,
      intro:
        "Auto je za zahradou. Vyber v každé řadě bezpečný kámen. Větve praskají a kočka chce dál spát.",
      hint: "Postupuj odspodu. Kámen je tichý, větev a kočka ne.",
    },
    {
      title: "Rožnov nespí",
      place: "SILNICE DO MĚSTA",
      kind: "drive",
      image: "midnight-cottage",
      duration: 58,
      intro:
        "Jeď mezi překážkami. Ťukni na pruh nebo použij šipky. Držením brzdy zpomalíš. Uprostřed cesty můžeš doplnit palivo.",
      hint: "Vyhni se kuželům. Drž Brzdu pro více času. Auto vydrží tři nárazy.",
    },
    {
      title: "Snídaně se sama nekoupí",
      place: "NOČNÍ POTRAVINY",
      kind: "shop",
      image: "night-shop",
      duration: 34,
      intro:
        "Mléko, pět rohlíků, sýr, jablko, máslo a čokoládu. Pozor na podobné obaly. Omyly můžeš z košíku vrátit.",
      hint: "Doplň seznam. Přebytečné kusy vrať tlačítkem − v košíku.",
    },
    {
      title: "Domů před svítáním",
      place: "SILNICE K CHATĚ",
      kind: "drive",
      image: "midnight-cottage",
      duration: 53,
      intro:
        "Nákup je v kufru. Cesta zpět je rušnější a za kopcem už svítá. Dovez všechno v pořádku domů.",
      hint: "Stejné ovládání, více překážek. Brzda pomůže při změně pruhu.",
    },
    {
      title: "Jako bys tu nebyl",
      place: "ZPÁTKY V CHATĚ",
      kind: "return",
      image: "cottage-floor",
      duration: 22,
      intro:
        "Zavři dveře, vrať klíče na správné místo a boty do botníku. Pak ještě čtyři tiché schody.",
      hint: "Pamatuješ, kde byly klíče? Vrať všechno na své místo.",
    },
    {
      title: "Ještě pět minut…",
      place: "ZPÁTKY POD PEŘINOU",
      kind: "finale",
      image: "cottage-floor",
      duration: 14,
      intro:
        "Nákup do kuchyně, věci uklidit a rychle pod peřinu. Až zazvoní budík, budeš zase vzorný spáč.",
      hint: "Drž každé tlačítko až do konce. Tohle už zvládneš potichu.",
    },
  ];
  const products = [
    { id: "milk", name: "Mléko", icon: 8, need: 1 },
    { id: "roll", name: "Rohlík", icon: 9, need: 5 },
    { id: "cheese", name: "Sýr", icon: 10, need: 1 },
    { id: "apple", name: "Jablko", icon: 11, need: 1 },
    { id: "butter", name: "Máslo", icon: 12, need: 1 },
    { id: "chocolate", name: "Čokoláda", icon: 13, need: 1 },
    { id: "kefir", name: "Kefír", icon: 8, need: 0 },
    { id: "margarine", name: "Margarín", icon: 12, need: 0 },
    { id: "white", name: "Bílá čokoláda", icon: 13, need: 0 },
  ];
  root.GameData = { difficulties, levels, products };
  if (typeof module !== "undefined") module.exports = root.GameData;
})(typeof window !== "undefined" ? window : globalThis);
