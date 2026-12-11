# TP 17 — Comparer JSON, XML et Protobuf avec Node.js

Petit programme Node.js qui sérialise trois employés dans les formats JSON, XML et Protocol Buffers, écrit les données sur disque et compare leurs tailles ainsi que leurs temps moyens d'encodage et de décodage.

## Prérequis

- Node.js 14 ou plus récent
- npm

## Lancer le programme

```bash
npm install
npm start
```

Les fichiers produits se trouvent dans `output/` : `data.json`, `data.xml`, `data.proto` (binaire) et `comparison.json` (tailles, chronométrages et résultats décodés).

## Lecture des résultats

Le document de comparaison se base sur les trois employés du TP (Ali, Kamal et Amal). JSON et XML sont des formats textuels lisibles. XML répète des balises, ce qui le rend généralement plus volumineux. Protobuf est un format binaire décrit par `employee.proto` ; les numéros de champs remplacent les noms dans le message, ce qui réduit en général la taille.

Les temps affichés sont des moyennes en millisecondes sur 10 000 itérations. Avec un exemple aussi petit, le coût d'exécution, la machine et le moteur JavaScript influencent fortement les mesures : elles illustrent le mécanisme et ne constituent pas un benchmark général. gRPC s'appuie couramment sur Protobuf pour son format binaire compact et sa définition de schéma.

Le script décode chaque résultat et vérifie que les trois employés sont présents. Le XML inclut un élément racine `<root>` afin de former un document XML valide.
