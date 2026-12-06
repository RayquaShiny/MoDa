/* MoDa : traduction automatique selon la langue de l'appareil.
   - Le site est écrit en français (langue source). Si l'appareil est en français, rien ne change.
   - Sinon, tout texte affiché (pages, boutons, placeholders, messages, boîtes confirm/alert, texte dessiné
     dans les canvas des jeux) est traduit à la volée : dictionnaire intégré (anglais complet) puis, pour les autres
     langues, traducteur intégré au navigateur (API Translator, Chrome/Edge récents, sur l'appareil, sans serveur).
   - Sans dictionnaire ni traducteur pour la langue, on affiche l'anglais.
   - Forcer une langue (test) : localStorage.setItem("moda.lang","es") puis recharger ; "fr" pour revenir au français.
   - Pour ajouter une langue à la main : ajouter DICT.xx = {...} et PATS.xx = [...] comme pour « en ». */
(function () {
  "use strict";
  var SRC = "fr";
  var forced = "";
  try { forced = localStorage.getItem("moda.lang") || ""; } catch (e) {}
  var list = forced ? [forced] : (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || SRC]);
  var locale = String(list[0] || SRC);
  var lang = locale.toLowerCase().split(/[-_]/)[0] || SRC;
  var api = { lang: lang, locale: locale, t: function (s) { return s; }, ts: function (s) { return s; } };
  window.I18N = api;
  document.documentElement.lang = lang;
  if (lang === SRC) return;

  /* ---------------------------------------------------------------- Dictionnaire fr → en */
  var DICT = {}, PATS = {};
  DICT.en = {
    /* En-tête, compte */
    "MoDa – jeux entre potes": "MoDa – games with friends",
    "Reconnexion…": "Reconnecting…", "Installer": "Install", "Déconnexion": "Log out",
    "Connexion": "Log in", "Créer un compte": "Create an account", "Crée ton compte": "Create your account",
    "Content de te revoir": "Good to see you again", "Content de te revoir 👋": "Good to see you again 👋",
    "Continuer avec Google": "Continue with Google", "ou avec ton email": "or with your email",
    "Pseudo (visible par tes amis)": "Username (visible to your friends)",
    "3 à 16 lettres, chiffres ou _": "3 to 16 letters, digits or _",
    "3 à 16 lettres, chiffres ou _ (sans espace ni accent)": "3 to 16 letters, digits or _ (no spaces or accents)",
    "Email (ou pseudo owner)": "Email (or owner username)", "Email": "Email", "Mot de passe": "Password",
    "6 caractères minimum": "6 characters minimum", "Confirme ton code (première connexion)": "Confirm your code (first login)",
    "Se connecter": "Log in", "Créer mon compte": "Create my account", "Mot de passe oublié ?": "Forgot your password?",
    "Afficher le mot de passe": "Show password", "Masquer le mot de passe": "Hide password",
    "ex : Rayqua_42": "e.g. Rayqua_42", "toi@exemple.com": "you@example.com", "Ton mot de passe": "Your password",
    "Un pseudo, un email, un mot de passe : et c'est parti.": "A username, an email, a password: and you're off.",
    "Connecte-toi pour retrouver tes potes et tes lobbys.": "Log in to find your friends and your lobbies.",
    "✔ Pseudo valide": "✔ Valid username",
    "Pseudo : 3 à 16 lettres, chiffres ou _": "Username: 3 to 16 letters, digits or _",
    "Code : 6 caractères minimum": "Code: 6 characters minimum",
    "Mot de passe : 6 caractères minimum": "Password: 6 characters minimum",
    "Mot de passe trop court (6 caractères min.)": "Password too short (6 characters min.)",
    "Les deux codes sont différents": "The two codes don't match",
    "Email ou mot de passe incorrect": "Incorrect email or password", "Adresse email invalide": "Invalid email address",
    "Entre ton email": "Enter your email", "Entre ton mot de passe": "Enter your password",
    "Email ou pseudo": "Email or username", "Entre ton email ou ton pseudo": "Enter your email or username", "Email ou pseudo invalide": "Invalid email or username",
    "Pseudo, email ou mot de passe incorrect": "Incorrect username, email or password",
    "Si ce pseudo existe, un email de réinitialisation vient d'être envoyé (regarde aussi dans les spams).": "If this username exists, a reset email has just been sent (check your spam too).",
    "Entre l'email (ou le pseudo) de ton compte, puis clique sur « Mot de passe oublié ? »": "Enter your account email (or username), then click “Forgot your password?”",
    "Email déjà utilisé : connecte-toi plutôt": "Email already in use: log in instead",
    "Pas de connexion internet": "No internet connection", "Ce compte est désactivé": "This account is disabled",
    "Ce pseudo est réservé": "This username is reserved", "Cette adresse est réservée": "This address is reserved",
    "Compte owner protégé": "Protected owner account", "Accès réservé à rayqua": "Access reserved to rayqua",
    "Impossible de créer le profil": "Unable to create the profile",
    "Trop d'essais, réessaie dans quelques minutes": "Too many attempts, try again in a few minutes",
    "Ce mode de connexion n'est pas activé dans Firebase (Authentication > Sign-in method)": "This sign-in method is not enabled in Firebase (Authentication > Sign-in method)",
    "Domaine non autorisé : ajoute-le dans Firebase > Authentication > Paramètres > Domaines autorisés": "Unauthorized domain: add it in Firebase > Authentication > Settings > Authorized domains",
    "Clé Firebase invalide : vérifie la config en haut de app.js": "Invalid Firebase key: check the config at the top of app.js",
    "Config Firebase manquante dans app.js": "Firebase config missing in app.js",
    "Entre l'email de ton compte, puis clique sur « Mot de passe oublié ? »": "Enter your account email, then click “Forgot your password?”",
    "Ton compte s'est connecté sur un autre appareil : cette session a été fermée": "Your account signed in on another device: this session was closed",
    "Désolé, mais vous n’avez pas réussi à atteindre ce site": "Sorry, you could not reach this site",
    "Hors ligne : reconnexion…": "Offline: reconnecting…", "Reconnecté ✅": "Reconnected ✅",
    "Accès refusé par les règles Firebase": "Access denied by the Firebase rules",
    "Action refusée : les règles Firebase doivent autoriser les owners à écrire dans lobbies, games et stats": "Action denied: the Firebase rules must allow owners to write to lobbies, games and stats",
    /* Accueil */
    "Jeux": "Games", "Annonces": "Announcements", "Settings": "Settings", "Stats": "Stats", "Admin": "Admin",
    "Les infos importantes de l'équipe MoDa.": "Important news from the MoDa team.",
    "Image": "Image", "Publier": "Publish", "Écris une annonce…": "Write an announcement…",
    "Lien vidéo (YouTube ou .mp4, en https)": "Video link (YouTube or .mp4, https)",
    "Aucune annonce pour l'instant.": "No announcements yet.", "Annonce publiée": "Announcement published",
    "Annonce supprimée": "Announcement deleted", "Suppression impossible": "Couldn't delete",
    "Écris quelque chose ou ajoute une image / une vidéo": "Write something or add an image / a video",
    "Le lien vidéo doit commencer par https://": "The video link must start with https://",
    "Image illisible ou trop lourde": "Unreadable or too large image",
    "Publication impossible : les règles Firebase sont-elles à jour ?": "Couldn't publish: are the Firebase rules up to date?",
    "Retirer l'image": "Remove image", "Sûr ?": "Sure?",
    "Réagir": "React", "Réagir avec un emoji": "React with an emoji", "Récents": "Recent",
    "Réaction impossible : les règles Firebase sont-elles à jour ?": "Couldn't react: are the Firebase rules up to date?",
    "Micro (chat vocal)": "Microphone (voice chat)", "Autoriser le micro dans les jeux": "Allow the microphone in games",
    "Activé : tu parles dans le chat vocal des jeux (ton navigateur peut demander l'autorisation du micro).": "On: you talk in the games' voice chat (your browser may ask for microphone permission).",
    "Désactivé : aucun jeu ne demande ton micro. Tu entends toujours les autres, mais ils ne t'entendent pas.": "Off: no game asks for your microphone. You still hear the others, but they can't hear you.",
    "Micro autorisé dans les jeux": "Microphone allowed in games", "Micro désactivé dans tous les jeux": "Microphone disabled in all games",
    "Afficher les statistiques à la place des jeux": "Show statistics instead of the games",
    "Jouer avec tes potes": "Play with your friends",
    "Choisis un jeu ci-dessous pour créer un lobby, puis invite tes amis. Ou rejoins un pote avec son code.": "Pick a game below to create a lobby, then invite your friends. Or join a friend with their code.",
    "Choisis un jeu pour créer un lobby": "Pick a game to create a lobby",
    "Code du lobby": "Lobby code", "Rejoindre": "Join",
    "Jouable en solo": "Playable solo", "dès 1 joueur, tu peux lancer seul": "from 1 player, you can start alone",
    "Multijoueur": "Multiplayer", "il faut être au moins 2": "at least 2 players needed",
    "Grand groupe": "Big group", "il faut au moins 4 joueurs": "at least 4 players needed",
    "Serveur ouvert": "Open server", "pas de lobby : tu arrives direct, comme un jeu en ligne": "no lobby: you jump straight in, like an online game",
    "serveur ouvert": "open server", "mange, grandis, deviens un requin": "eat, grow, become a shark",
    "Survie coop": "Co-op Survival", "Évasion coop": "Co-op Escape", "La barre malicieuse": "The Mischievous Bar",
    "labyrinthe": "maze", "farme, améliore, renais": "farm, upgrade, be reborn", "cueille, vends, progresse": "pick, sell, progress",
    "dernier en vie": "last one alive", "obus qui rebondissent": "bouncing shells",
    "pousse-les hors de l'arène": "push them out of the arena", "esquive, saute, survis 5 s": "dodge, jump, survive 5 s",
    "évite les murs": "avoid the walls", "trouve les imposteurs": "find the impostors",
    "Sous maintenance": "Under maintenance", "Maintenance · accès owner": "Maintenance · owner access",
    "Aucun lobby ouvert": "No open lobby", "Aucun lobby pour l'instant": "No lobby yet",
    /* Lobby */
    "Prêt": "Ready", "Pas prêt": "Not ready", "✔ prêt": "✔ ready", "Lancer la partie": "Start the game", "Quitter": "Leave",
    "Invite un ami avec le bouton « Inviter » de la liste à droite, ou donne-lui le code.": "Invite a friend with the “Invite” button in the list on the right, or give them the code.",
    "Crée d'abord un lobby": "Create a lobby first", "Invitation envoyée": "Invitation sent",
    "Lobby introuvable": "Lobby not found", "Lobby": "Lobby", "Partie déjà en cours": "Game already in progress",
    "La partie n'existe plus": "The game no longer exists", "Le lobby a été fermé": "The lobby was closed",
    "Serveur plein": "Server full", "Tous les serveurs STA I sont pleins": "All STA I servers are full",
    "Tous les serveurs Feed & Grow sont pleins": "All Feed & Grow servers are full",
    "Tous les serveurs STA II sont pleins": "All STA II servers are full",
    "🛠️ STA II · histoire (aperçu owner)": "🛠️ STA II · story (owner preview)",
    "📦 Livraison urgente": "📦 Urgent delivery",
    "Livraison urgente": "Urgent delivery",
    "CHAPITRE 1": "CHAPTER 1",
    "🏁 Chapitre 1 terminé": "🏁 Chapter 1 complete",
    "Parle à Marco": "Talk to Marco",
    "Récupère le colis à l'entrepôt": "Pick up the package at the warehouse",
    "Livre le colis à la Tour Mercier": "Deliver the package to the Mercier Tower",
    "Retourne voir Marco": "Go back to Marco",
    "Quête terminée ✔": "Quest complete ✔",
    "La suite arrive bientôt…": "More coming soon…",
    "Parler": "Talk", "Conduire": "Drive", "Sortir": "Get out",
    "ZQSD / flèches : conduire · E : sortir": "WASD / arrows: drive · E: get out",
    "Récupérer le colis": "Pick up the package",
    "Livrer le colis": "Deliver the package",
    "ENTREPÔT": "WAREHOUSE",
    "TOUR MERCIER": "MERCIER TOWER",
    "Réceptionniste": "Receptionist",
    "Recommencer l'histoire": "Restart the story",
    "Recommencer l'histoire depuis le début ?": "Restart the story from the beginning?",
    "ZQSD / flèches : bouger · glisse : caméra · E : interagir": "WASD / arrows: move · drag: camera · E: interact",
    "STA II · histoire (aperçu owner) : ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra · E pour parler / interagir / conduire": "STA II · story (owner preview): WASD / arrows to move · drag (or hold click) to rotate the camera · E to talk / interact / drive",
    "Eh, toi ! Tu tombes bien. J'ai un petit service à te demander.": "Hey, you! Perfect timing. I need a small favor.",
    "Un colis m'attend à l'entrepôt, tout au bout de la ville. Je ne peux pas aller le chercher moi-même : on me surveille.": "A package is waiting for me at the warehouse, way across town. I can't go and get it myself: I'm being watched.",
    "Apporte-le ensuite à la Tour Mercier. Pas de questions, pas de détour.": "Then bring it to the Mercier Tower. No questions, no detours.",
    "Je te donne 500 $ à ton retour. Allez, file ! Suis la flèche pour trouver ton chemin.": "I'll give you $500 when you're back. Go on, get moving! Follow the arrow to find your way.",
    "Le colis t'attend à l'entrepôt. Suis la flèche et ne traîne pas !": "The package is waiting at the warehouse. Follow the arrow and don't dawdle!",
    "Tu l'as ? Parfait. Maintenant, direction la Tour Mercier, vite !": "You've got it? Perfect. Now head to the Mercier Tower, quick!",
    "Alors, tout s'est bien passé ? Je savais que je pouvais compter sur toi.": "So, did everything go well? I knew I could count on you.",
    "Voilà tes 500 $. Tu les as bien mérités.": "Here's your $500. You earned it.",
    "Garde l'oreille ouverte : j'aurai d'autres affaires pour toi très bientôt.": "Keep your ears open: I'll have more jobs for you very soon.",
    "Reviens me voir plus tard, je prépare la suite…": "Come see me later, I'm working on what's next…",
    "Tu entres dans l'entrepôt et attrapes le colis posé sur l'établi. Il est plus lourd que prévu…": "You walk into the warehouse and grab the package sitting on the workbench. It's heavier than expected…",
    "Direction la Tour Mercier !": "Head to the Mercier Tower!",
    "Un colis pour la Tour Mercier ? Donnez, je préviens monsieur Mercier tout de suite.": "A package for the Mercier Tower? Give it here, I'll let Mr. Mercier know right away.",
    "Tu poses le colis sur le comptoir. Retourne voir Marco pour ta récompense.": "You set the package on the counter. Go back to Marco for your reward.",
    "bientôt · compte à rebours": "coming soon · countdown",
    "Chargement de STA II…": "Loading STA II…",
    "⚠️ Impossible de charger la 3D : vérifie ta connexion puis relance le jeu.": "⚠️ Unable to load 3D: check your connection and restart the game.",
    "Le prochain jeu arrive avec les vacances de Noël": "The next game arrives with the Christmas holidays",
    "🎉 Les vacances de Noël ont commencé ! STA II arrive très bientôt.": "🎉 The Christmas holidays have started! STA II is coming very soon.",
    "🎄 Début des vacances : samedi 19 décembre 2026": "🎄 Holidays start: Saturday, December 19, 2026",
    "jours": "days", "heures": "hours", "minutes": "minutes", "secondes": "seconds",
    "🛠️ STA II · aperçu owner": "🛠️ STA II · owner preview",
    "ZQSD / flèches : bouger · glisse pour tourner la caméra": "WASD / arrows: move · drag to rotate the camera",
    "Aperçu owner de STA II : joystick ou ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra": "STA II owner preview: joystick or WASD / arrows to move · drag (or hold click) to rotate the camera",
    "STA II arrive bientôt : le compte à rebours indique le début des vacances de Noël": "STA II is coming soon: the countdown shows the start of the Christmas holidays",
    "Tu as été retiré de ce lobby par un admin": "You were removed from this lobby by an admin",
    "Un admin t'a retiré du lobby": "An admin removed you from the lobby",
    "En attente que tout le monde soit prêt…": "Waiting for everyone to be ready…",
    "Quitter la partie ?": "Leave the game?", "Quitter la partie": "Leave the game",
    "Tu es l'hôte : la partie s'arrêtera pour tout le monde. Quitter ?": "You are the host: the game will stop for everyone. Leave?",
    "Il faut au moins 2 joueurs pour lancer Tanks (ajoute un bot 🤖 dans le lobby)": "You need at least 2 players to start Tanks (add a bot 🤖 in the lobby)",
    "Il faut au moins 2 joueurs pour lancer un battle royale (ajoute un bot 🤖 dans le lobby)": "You need at least 2 players to start a battle royale (add a bot 🤖 in the lobby)",
    "Chat vocal : oui": "Voice chat: on", "Chat vocal : non": "Voice chat: off", "Équipes : oui": "Teams: on", "Équipes : non": "Teams: off",
    "Difficulté :": "Difficulty:", "lente": "slow", "normale": "normal", "rapide": "fast",
    "(hôte)": "(host)", "Niveau": "Level",
    /* Amis */
    "Amis": "Friends", "Ajouter": "Add", "Pseudo de l'ami": "Friend's username", "Accepter": "Accept", "Refuser": "Decline",
    "Inviter": "Invite", "Demande envoyée": "Request sent", "Aucun joueur avec ce pseudo": "No player with that username",
    "C'est toi !": "That's you!", "Personne en ligne": "Nobody online", "Personne": "Nobody", "En partie": "In game",
    "Observer": "Spectate", "Fermer": "Close", "Retirer": "Remove", "ce joueur": "this player",
    /* Jeu */
    "Boutique": "Shop", "Emotes": "Emotes", "Charge": "Dash", "Haut": "Up", "Gauche": "Left", "Bas": "Down", "Droite": "Right",
    "Commandes": "Controls", "Son": "Sound", "Micro": "Microphone", "Aide": "Help", "Aide du jeu": "Game help",
    "Pas d'aide pour ce jeu.": "No help for this game.", "Jeu": "Game", "Fin de partie": "Game over", "Match nul": "Draw",
    "Préparez-vous !": "Get ready!", "Retourne dans la zone !": "Get back in the zone!", "⚠️ La zone rétrécit !": "⚠️ The zone is shrinking!",
    "Éliminé 👀 tu regardes la fin de la partie": "Eliminated 👀 you're watching the end of the game",
    "👁️ Mode observateur : tu regardes la partie sans jouer": "👁️ Spectator mode: you watch the game without playing",
    "Micro actif : touche pour couper": "Mic on: tap to mute", "Micro coupé : touche pour réactiver": "Mic muted: tap to unmute",
    "Micro désactivé dans Settings": "Microphone disabled in Settings", "Micro indisponible : touche pour réessayer": "Microphone unavailable: tap to retry",
    "Commandes : croix. Toucher pour passer au joystick": "Controls: d-pad. Tap to switch to joystick",
    "Commandes : joystick. Toucher pour passer à la croix": "Controls: joystick. Tap to switch to d-pad",
    "Glisse ton doigt pour tourner": "Slide your finger to turn", "Glisse ton pouce pour te déplacer (tir automatique)": "Slide your thumb to move (auto-fire)",
    "Glisse ton pouce pour te déplacer · récupérez les 🗝️ puis rejoignez-vous tous sur la sortie": "Slide your thumb to move · collect the 🗝️ then all meet on the exit",
    "Pouce gauche : bouger · pouce droit : viser et tirer": "Left thumb: move · right thumb: aim and shoot",
    "Pouce gauche : rouler · pouce droit : viser et tirer (ça rebondit !)": "Left thumb: drive · right thumb: aim and shoot (it bounces!)",
    "📱 Astuce : tourne ton téléphone en paysage pour une vue plus grande": "📱 Tip: rotate your phone to landscape for a bigger view",
    "Flèches ou ZQSD / WASD. Sur mobile : glisse le doigt. ⭐ = +3 points, 🛡️ = traverse tout pendant 5 s.": "Arrow keys or ZQSD / WASD. On mobile: slide your finger. ⭐ = +3 points, 🛡️ = pass through everything for 5 s.",
    "Flèches ou ZQSD pour bouger, tu tires automatiquement. Sur mobile : glisse le pouce. Entre deux vagues, vote avec 1 / 2 / 3.": "Arrow keys or ZQSD to move, you shoot automatically. On mobile: slide your thumb. Between waves, vote with 1 / 2 / 3.",
    "Flèches ou ZQSD pour bouger. Ramassez toutes les 🗝️ (clés partagées), puis rejoignez-vous TOUS sur la sortie 🚪. Une plaque ● ouvre la porte de la même couleur tant que quelqu'un reste dessus : un copain passe de l'autre côté et active le levier pour la verrouiller ouverte. Évite les gardiens rouges : chaque contact coûte une vie à l'équipe ! Seul, la plaque ouvre la porte pour de bon.":
      "Arrow keys or ZQSD to move. Collect all the 🗝️ (shared keys), then ALL meet on the exit 🚪. A ● plate opens the door of the same color as long as someone stands on it: a friend goes through and pulls the lever to lock it open. Avoid the red guards: each touch costs the team a life! Playing alone, the plate opens the door for good.",
    "ZQSD / flèches : bouger · souris : viser · clic ou espace : tirer. Sur mobile : joystick gauche pour bouger, joystick droit pour viser (tu tires tant que ton doigt touche). Marche sur les objets pour les ramasser : la couleur du halo indique la rareté (vert < bleu < violet < doré), 💊 soigne et 🧪 donne du bouclier. Reste dans la zone !":
      "ZQSD / arrows: move · mouse: aim · click or space: shoot. On mobile: left joystick to move, right joystick to aim (you shoot while your finger touches). Walk over items to pick them up: the halo color shows rarity (green < blue < purple < gold), 💊 heals and 🧪 gives a shield. Stay in the zone!",
    "ZQSD / flèches : bouger · souris : viser · clic ou espace : tirer. Sur mobile : joystick gauche pour bouger, joystick droit pour viser et tirer. Tes obus rebondissent sur les murs (2 rebonds max) et peuvent te toucher après un rebond ! 3 obus touchés = détruit. 4 obus maximum en même temps. Dernier tank en vie gagne.":
      "ZQSD / arrows: move · mouse: aim · click or space: shoot. On mobile: left joystick to move, right joystick to aim and shoot. Your shells bounce off the walls (2 bounces max) and can hit you after a bounce! 3 hits = destroyed. 4 shells max at the same time. Last tank alive wins.",
    "a quitté la partie": "left the game", "a été emporté par la tempête": "was swept away by the storm", "est éliminé": "is eliminated",
    "terminée ! Vote :": "over! Vote:", "Vague": "Wave", "💥 Dégâts +": "💥 Damage +",
    "Pistolet": "Pistol", "Mitraillette": "SMG", "Fusil d'assaut": "Assault rifle", "Fusil à pompe": "Shotgun", "Sniper": "Sniper",
    "Peu commun": "Uncommon", "Rare": "Rare", "Épique": "Epic", "Légendaire": "Legendary", "Spécial Noël": "Christmas special",
    "Trousse de soin": "Medkit", "Potion de bouclier": "Shield potion",
    /* Mise à jour / installation */
    "Nouvelle version de MoDa disponible.": "A new version of MoDa is available.", "🚀 Nouvelle version de MoDa disponible.": "🚀 A new version of MoDa is available.",
    "Mettre à jour": "Update", "Mise à jour…": "Updating…",
    "✅ Mise à jour installée : retour dans ta partie…": "✅ Update installed: back to your game…",
    "🔄 Mise à jour : elle s'installera à la fin de la manche": "🔄 Update: it will install at the end of the round",
    "🔄 Mise à jour : sauvegarde puis rechargement…": "🔄 Update: saving then reloading…",
    "⚠️ index.html et app.js ne sont pas de la même version : renvoie les DEUX fichiers sur GitHub, puis recharge": "⚠️ index.html and app.js are not the same version: upload BOTH files to GitHub, then reload",
    "Installer MoDa sur iPhone": "Install MoDa on iPhone", "Dans": "In", "Safari": "Safari",
    ": touche le bouton Partager": ": tap the Share button", ", puis « Sur l’écran d’accueil ».": ", then “Add to Home Screen”.",
    /* Stats / admin */
    "Supprimer un compte": "Delete an account", "Supprimer": "Delete", "Entre un pseudo": "Enter a username",
    "Pseudo du compte à supprimer": "Username of the account to delete",
    "Supprime le compte d'un joueur et toutes ses données : profil, amis, demandes, invitations, réactions, classement et lobbys. Les comptes owner ne peuvent pas être supprimés. Irréversible.": "Deletes a player's account and all their data: profile, friends, requests, invitations, reactions, ranking and lobbies. Owner accounts cannot be deleted. Irreversible.",
    "Impossible : les comptes owner ne peuvent pas être supprimés": "Not possible: owner accounts cannot be deleted",
    "Suppression impossible : vérifie les règles Firebase": "Couldn't delete: check the Firebase rules",
    "Ce compte a été supprimé par un admin": "This account was deleted by an admin",
    "Statistiques": "Statistics", "en direct": "live", "Comptes": "Accounts", "Activité": "Activity", "Par jeu": "By game",
    "Heures de jeu": "Play hours", "(ton fuseau horaire)": "(your time zone)", "En ligne maintenant": "Online now",
    "Les 3 derniers connectés": "Last 3 logged in", "Lobbys et parties": "Lobbies and games", "Derniers inscrits": "Latest sign-ups",
    "owner": "owner", "Les actions s'appliquent tout de suite pour tout le monde.": "Actions apply immediately for everyone.",
    "Lobbys": "Lobbies", "Fermer tous les lobbys": "Close all lobbies", "Maintenance des jeux": "Game maintenance",
    "Désactive ou réactive chaque jeu. Les changements sont enregistrés et visibles par tous les joueurs.": "Disable or re-enable each game. Changes are saved and visible to all players.",
    "Thèmes de saison": "Seasonal themes",
    "Aperçu des 4 thèmes. Le thème normal suit la date. « Tester » l'applique sur ton appareil seulement, jusqu'au rechargement de la page.": "Preview of the 4 themes. The normal theme follows the date. “Try” applies it on your device only, until the page is reloaded.",
    "Tester": "Try", "Revenir au thème automatique": "Back to the automatic theme", "↺ Revenir au thème automatique": "↺ Back to the automatic theme",
    "Thème automatique rétabli": "Automatic theme restored", "Outils": "Tools",
    "Remettre à zéro « parties jouées »": "Reset “games played”", "Remettre le compteur « parties jouées » à zéro ?": "Reset the “games played” counter to zero?",
    "Statistiques remises à zéro": "Statistics reset",
    "Blocage par adresse IP": "IP address blocking",
    "Gestion réservée au compte rayqua. Les IP bannies sont vérifiées à l’ouverture de MoDa.": "Managed by the rayqua account only. Banned IPs are checked when MoDa opens.",
    "Adresse IP à bannir": "IP address to ban", "Bannir": "Ban", "Débannir": "Unban", "Bannir ID": "Ban ID",
    "Blocage par appareil": "Device blocking",
    "Chaque navigateur possède son propre ID. Tu peux bannir un seul appareil sans bloquer les autres sur le même Wi-Fi.": "Each browser has its own ID. You can ban a single device without blocking the others on the same Wi-Fi.",
    "ID d’appareil à bannir": "Device ID to ban", "ID d’appareil invalide": "Invalid device ID",
    "Appareil banni": "Device banned", "Appareil débanni": "Device unbanned", "IP bannie": "IP banned", "IP débannie": "IP unbanned",
    "Adresse IP invalide": "Invalid IP address", "Aucune IP bannie.": "No banned IP.",
    "Aucun appareil enregistré pour le moment.": "No device registered yet.", "Aucune connexion enregistrée pour le moment": "No connection recorded yet",
    "Joueur inconnu": "Unknown player", "Compte inconnu": "Unknown account", "IP inconnue": "Unknown IP", "date inconnue": "unknown date",
    "Impossible : cet appareil appartient à un compte owner.": "Not possible: this device belongs to an owner account.",
    "Impossible : cette adresse IP est aussi utilisée par un compte owner.": "Not possible: this IP address is also used by an owner account.",
    "Tous les lobbys sont fermés": "All lobbies are closed", "Mettre en maintenance": "Put under maintenance",
    "Désactiver la maintenance": "End maintenance", "Afficher le nom": "Show name", "Cacher le nom (???)": "Hide name (???)",
    "· Sous maintenance": "· Under maintenance", "· Disponible": "· Available", "· 🙈 Nom caché": "· 🙈 Name hidden",
    "Statistiques : accès refusé, vérifie les règles": "Statistics: access denied, check the rules",
    "Gestion IP/appareils : accès refusé, vérifie les règles": "IP/device management: access denied, check the rules",
    "Gestion IP/appareils : accès refusé": "IP/device management: access denied",
    "comptes créés": "accounts created", "connectés": "connected", "amitiés": "friendships", "parties jouées": "games played",
    "nouveaux (24 h)": "new (24 h)", "nouveaux (7 j)": "new (7 d)", "lobbys ouverts": "open lobbies", "parties en cours": "games in progress",
    "joueurs en lobby / partie": "players in lobby / game", "à l'instant": "just now", "veut être ami": "wants to be friends",
    "t'invite": "invites you"
  };

  /* Motifs avec variables : [RegExp sur le texte français (sans espaces autour), remplacement]. $1, $2… = groupes. */
  PATS.en = [
    [/^il y a (\d+) min$/, "$1 min ago"], [/^il y a (\d+) h$/, "$1 h ago"], [/^il y a (\d+) j$/, "$1 d ago"],
    [/^(\d+) % des comptes en ligne$/, "$1% of accounts online"],
    [/^(\d+) à (\d+) joueurs$/, "$1 to $2 players"],
    [/^Serveur (\S+) · 1 joueur$/, "Server $1 · 1 player"],
    [/^(\d+) m$/, "$1 m"],
    [/^Serveur (\S+) · (\d+) joueurs$/, "Server $1 · $2 players"],
    [/^(.+) · saison actuelle$/, "$1 · current season"],
    [/^(.+) est actuellement en maintenance\.$/, "$1 is currently under maintenance."],
    [/^(\d+) h : (\d+) parties?$/, "$1 h: $2 game(s)"],
    [/^(.+) gagne !$/, "$1 wins!"], [/^(.+) a été retiré$/, "$1 was removed"],
    [/^(\d+) parties? · (\d+) % · durée moy\. (.+)$/, "$1 game(s) · $2% · avg. duration $3"],
    [/^(.+) est éliminé$/, "$1 is eliminated"], [/^(.+) s'est détruit$/, "$1 destroyed itself"],
    [/^(.+) a quitté la partie$/, "$1 left the game"], [/^(.+) a été emporté par la tempête$/, "$1 was swept away by the storm"],
    [/^(.+) terminée ! Vote :$/, "$1 over! Vote:"],
    [/^Aperçu : (.+) \(jusqu'au rechargement\)$/, "Preview: $1 (until reload)"],
    [/^Défaite au niveau (\d+) · (\d+) réussis?$/, "Defeat at level $1 · $2 cleared"],
    [/^Défaite à la vague (\d+) · ☠ (\d+)$/, "Defeat at wave $1 · ☠ $2"],
    [/^Niveau (\d+) réussi !$/, "Level $1 cleared!"], [/^Vague (\d+)$/, "Wave $1"],
    [/^Email envoyé à (.+) : clique sur le lien reçu \(regarde aussi dans les spams\)\.$/, "Email sent to $1: click the link you received (check your spam too)."],
    [/^En ligne maintenant \((\d+)\)$/, "Online now ($1)"],
    [/^Fermer le lobby (.+) \?$/, "Close lobby $1?"],
    [/^Fermer les (\d+) lobby\(s\) \? Les parties en cours s'arrêtent pour tout le monde\.$/, "Close the $1 lobby(ies)? Games in progress stop for everyone."],
    [/^Impossible de rejoindre (.+) \((.+)\)$/, "Unable to join $1 ($2)"],
    [/^Le pseudo « (.+) » était pris : tu es (.+)$/, "The username “$1” was taken: you are $2"],
    [/^Supprimer définitivement le compte « (.+) » et toutes ses données \? Cette action est irréversible\.$/, "Permanently delete the account “$1” and all its data? This cannot be undone."],
    [/^Compte « (.+) » supprimé$/, "Account “$1” deleted"],
    [/^Lobby (.+) fermé$/, "Lobby $1 closed"], [/^Lobby plein \((\d+) max\)$/, "Lobby full ($1 max)"],
    [/^Première connexion de (.+) : confirme ton code ci-dessous, puis clique à nouveau$/, "First login of $1: confirm your code below, then click again"],
    [/^Retirer (.+) du lobby (.+) \?$/, "Remove $1 from lobby $2?"],
    [/^(.+) veut être ami$/, "$1 wants to be friends"], [/^(.+) t'invite$/, "$1 invites you"],
    [/^⏳ Il faut au moins (\d+) joueurs pour lancer la partie \((\d+)\/(\d+)\) : invite un pote ou ajoute un bot 🤖 ?!$/, "⏳ You need at least $1 players to start the game ($2/$3): invite a friend or add a bot 🤖!"],
    [/^⏳ Il faut au moins (\d+) joueurs pour lancer la partie \((\d+)\/(\d+)\) : invite un pote ?!$/, "⏳ You need at least $1 players to start the game ($2/$3): invite a friend!"],
    [/^👥 Le mode équipes demande un nombre pair de joueurs, bots inclus \((\d+) actuellement\) : ajoute ou retire un bot 🤖 ou un joueur\.$/, "👥 Team mode needs an even number of players, bots included ($1 right now): add or remove a bot 🤖 or a player."],
    [/^🌀 Zone dans (\d+) s$/, "🌀 Zone in $1 s"], [/^💥 (\d+) en vie$/, "💥 $1 alive"], [/^🏆 (.+) gagne ! ☠ (\d+)$/, "🏆 $1 wins! ☠ $2"],
    [/^(.+) : maintenance activée\.$/, "$1: maintenance on."], [/^(.+) : maintenance désactivée\.$/, "$1: maintenance off."],
    [/^(.+) : nom caché \(\?\?\?\)\.$/, "$1: name hidden (???)."], [/^(.+) : nom visible\.$/, "$1: name visible."],
    [/^(.+) · Sous maintenance$/, "$1 · Under maintenance"], [/^(.+) · Disponible$/, "$1 · Available"],
    [/^en direct · (.+)$/, "live · $1"], [/^Aide · (.+)$/, "Help · $1"], [/^Erreur : (.+)$/, "Error: $1"],
    [/^Il faut au moins (\d+) joueurs$/, "At least $1 players needed"]
  ];

  /* ---------------------------------------------------------------- Moteur */
  var dict = DICT[lang] || DICT.en, pats = PATS[lang] || PATS.en, hasOwn = !!DICT[lang];
  var enDict = DICT.en, enPats = PATS.en;
  var outs = new Set();              // textes déjà traduits (jamais retraduits)
  Object.keys(enDict).forEach(function (k) { outs.add(enDict[k]); });
  var memo = new Map();              // fr -> sortie (dictionnaire)
  var cache = {};                    // fr -> sortie (traducteur navigateur), persistant
  var CK = "moda.i18n." + lang;
  try { cache = JSON.parse(localStorage.getItem(CK) || "{}") || {}; } catch (e) { cache = {}; }
  var cacheN = Object.keys(cache).length, saveT = 0;
  function saveCache() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try {
        if (cacheN > 900) { cache = {}; cacheN = 0; }
        localStorage.setItem(CK, JSON.stringify(cache));
      } catch (e) {}
    }, 800);
  }
  var LETTER = /[A-Za-zÀ-ÿ]/;
  var FRENCH = /[àâçéèêëîïôûùüÿœ«»]|\b(le|la|les|un|une|des|du|de|et|est|pas|pour|avec|tu|ton|ta|tes|je|il|elle|nous|vous|qui|que|dans|sur|ou|à|au|aux|ce|cette|ces|se|sa|son|ses|mon|ma|mes|en|ne|plus|tout|tous|sans|mais|donc|alors)\b/i;
  function applyPats(s, P) {
    for (var i = 0; i < P.length; i++) {
      var m = P[i][0].exec(s);
      if (m) { return s.replace(P[i][0], P[i][1]); }
    }
    return null;
  }
  /* Traduction par dictionnaire seulement (synchrone). Renvoie null si inconnu. */
  function dictTr(s, D, P, depth) {
    if (D[s] !== undefined) return D[s];
    var p = applyPats(s, P);
    if (p !== null) return p;
    if ((depth || 0) < 3) {
      if (s.indexOf(" · ") > 0) {                       // « 1 à 8 joueurs · labyrinthe »
        var parts = s.split(" · "), any = false;
        var res = parts.map(function (x) { var r = dictTr(x.trim(), D, P, (depth || 0) + 1); if (r !== null) any = true; return r === null ? x : r; });
        if (any) return res.join(" · ");
      }
      var mm = /^([^A-Za-zÀ-ÿ0-9]+)(.+)$/.exec(s);       // préfixe emoji / symbole : « 🎮 Jeux »
      if (mm && LETTER.test(mm[2])) { var r2 = dictTr(mm[2], D, P, (depth || 0) + 1); if (r2 !== null) return mm[1] + r2; }
      var sm = /^(.+?)([\s:!?…\.]+|[^A-Za-zÀ-ÿ0-9\s]+)$/.exec(s);   // ponctuation finale
      if (sm && LETTER.test(sm[1])) { var r3 = dictTr(sm[1], D, P, (depth || 0) + 1); if (r3 !== null) return r3 + sm[2]; }
    }
    return null;
  }
  function known(s) { return dictTr(s, enDict, enPats) !== null; }
  /* Traduction synchrone complète (dictionnaire de la langue, cache du traducteur, sinon anglais) */
  function trSync(s) {
    if (typeof s !== "string" || !LETTER.test(s)) return s;
    var core = s.trim();
    if (!core || outs.has(core)) return s;
    var hit = memo.get(core);
    if (hit === undefined) {
      hit = null;
      if (hasOwn) hit = dictTr(core, dict, pats);
      if (hit === null && cache[core] !== undefined) hit = cache[core];
      if (hit === null && !hasOwn) hit = dictTr(core, enDict, enPats);
      if (memo.size > 4000) memo.clear();
      memo.set(core, hit);
    }
    if (hit === null) return s;
    var i = s.indexOf(core);
    return s.slice(0, i) + hit + s.slice(i + core.length);
  }
  api.t = api.ts = trSync;

  /* ---------------------------------------------------------------- Traducteur du navigateur (autres langues) */
  var translator = null, pending = new Set(), asked = new Set(), rescanT = 0;
  function rescanSoon() { clearTimeout(rescanT); rescanT = setTimeout(function () { scan(document.body); scanAttrs(document.body); document.title = trSync(document.title); }, 120); }
  function wantApi(core) {
    if (!translator || cache[core] !== undefined || asked.has(core)) return;
    if (!(known(core) || (/\s/.test(core) && FRENCH.test(core) && core.length > 7))) return;
    asked.add(core);
    translator.translate(core).then(function (r) {
      if (r && typeof r === "string") { cache[core] = r; cacheN++; outs.add(r); memo.delete(core); saveCache(); rescanSoon(); }
    }).catch(function () {});
  }
  if ("Translator" in self) {
    var opts = { sourceLanguage: SRC, targetLanguage: lang };
    Translator.availability(opts).then(function (av) {
      if (av === "available") return Translator.create(opts).then(function (t) { translator = t; rescanSoon(); });
      if (av === "downloadable" || av === "downloading") {
        // Le téléchargement du modèle demande un geste de l'utilisateur : on attend la première touche/clic.
        var go = function () {
          removeEventListener("pointerdown", go, true); removeEventListener("keydown", go, true);
          Translator.create(opts).then(function (t) { translator = t; rescanSoon(); }).catch(function () {});
        };
        addEventListener("pointerdown", go, true); addEventListener("keydown", go, true);
      }
    }).catch(function () {});
  }

  /* ---------------------------------------------------------------- DOM */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, NOSCRIPT: 1, SVG: 1, CANVAS: 1 };
  var nodeSt = new WeakMap();        // nœud texte -> dernière sortie écrite par nous
  var attrSt = new WeakMap();        // élément -> { attr: dernière sortie }
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  function skipEl(el) { for (; el && el.nodeType === 1; el = el.parentNode) { if (SKIP[el.nodeName.toUpperCase()] || (el.hasAttribute && el.hasAttribute("data-notr"))) return true; } return false; }
  function doText(n) {
    var v = n.data;
    if (nodeSt.get(n) === v) return;
    if (!LETTER.test(v)) return;
    if (skipEl(n.parentNode)) return;
    var out = trSync(v);
    if (out !== v) { nodeSt.set(n, out); n.data = out; }
    else { var core = v.trim(); if (core) wantApi(core); }
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skipEl(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) doText(n);
  }
  function doAttr(el, a) {
    var v = el.getAttribute(a); if (!v) return;
    var st = attrSt.get(el) || {};
    if (st[a] === v) return;
    var out = trSync(v);
    if (out !== v) { st[a] = out; attrSt.set(el, st); el.setAttribute(a, out); }
    else { var core = v.trim(); if (core) wantApi(core); }
  }
  function scanAttrs(root) {
    if (!root || (root.nodeType !== 1 && root.nodeType !== 11)) return;
    if (root.nodeType === 1) ATTRS.forEach(function (a) { if (root.hasAttribute(a)) doAttr(root, a); });
    var q = root.querySelectorAll("[placeholder],[title],[aria-label],[alt]");
    for (var i = 0; i < q.length; i++) ATTRS.forEach(function (a) { if (q[i].hasAttribute(a)) doAttr(q[i], a); });
  }
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") { if (!skipEl(m.target)) doAttr(m.target, m.attributeName); }
      else m.addedNodes.forEach(function (n) { if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) { scan(n); scanAttrs(n); } });
    }
  });
  function start() {
    document.title = trSync(document.title);
    scan(document.body); scanAttrs(document.body);
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  /* ---------------------------------------------------------------- Boîtes natives et canvas des jeux */
  ["confirm", "alert"].forEach(function (k) { var o = window[k]; if (o) window[k] = function (m) { return o.call(window, trSync(String(m))); }; });
  var CP = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (CP) ["fillText", "strokeText", "measureText"].forEach(function (k) {
    var o = CP[k];
    CP[k] = function (t) { var a = arguments; if (typeof t === "string" && t.length > 2) { a = Array.prototype.slice.call(arguments); a[0] = trSync(t); } return o.apply(this, a); };
  });
})();
