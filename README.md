# AgriSmart

AgriSmart reprend les écrans, le design et les interactions du modèle Smart, avec l’identité AgriSmart et l’interface en français.

## Lancer l’application

```bash
cd agrismart-app
npm ci
npm start
```

Scanne le QR code avec Expo Go pour ouvrir l’application sur téléphone. Lance `npm run web` pour l’ouvrir dans le navigateur.

## Mettre à jour les écrans

Les écrans utilisés par l’app sont dans `agrismart-app/smart-model/src`. Après une modification, régénère le document Expo depuis `agrismart-app`.

```bash
npm ci --prefix smart-model
npm run build:smart
```

Les écrans utilisent les interactions et données de démonstration du modèle Smart. Voir les [attributions du modèle](agrismart-app/smart-model/ATTRIBUTIONS.md).

## Activer l’analyse des plantes

Démarre le serveur AgriSmart depuis `server/` avec `npm ci` puis `npm start`. Le fichier `server/.env` doit contenir une clé `OPENAI_API_KEY` valide.

Au lancement d’Expo, `EXPO_PUBLIC_SERVER_URL` permet d’indiquer l’adresse du serveur. Sur téléphone, utilise l’adresse réseau de l’ordinateur qui héberge le serveur.
