import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

type Lang = 'fr' | 'en';

type Translations = Record<string, Record<Lang, string>>;

const t: Translations = {
  // Sidebar
  'nav.dashboard': { fr: 'Dashboard', en: 'Dashboard' },
  'nav.actions': { fr: 'Mes Actions', en: 'My Actions' },
  'nav.ecoscore': { fr: 'Éco-Score', en: 'Eco-Score' },
  'nav.challenges': { fr: 'Défis', en: 'Challenges' },
  'nav.consumption': { fr: 'Consommation', en: 'Consumption' },
  'nav.predictions': { fr: 'Prédictions IA', en: 'AI Predictions' },
  'nav.aichat': { fr: 'Coach IA', en: 'AI Coach' },
  'nav.comparator': { fr: 'Comparateur IA', en: 'AI Comparator' },
  'nav.colocation': { fr: 'Colocation', en: 'Shared Housing' },
  'nav.alerts': { fr: 'Alertes IA', en: 'AI Alerts' },
  'nav.etiquettes': { fr: 'Étiquettes', en: 'Energy Labels' },
  'nav.settings': { fr: 'Paramètres', en: 'Settings' },
  'nav.leaderboard': { fr: 'Classement', en: 'Leaderboard' },
  'nav.goals': { fr: 'Objectifs', en: 'Goals' },
  'nav.export': { fr: 'Exporter', en: 'Export' },
  'nav.admin': { fr: 'Administration', en: 'Administration' },
  'nav.navigation': { fr: 'Navigation', en: 'Navigation' },
  'nav.manageTips': { fr: 'Gérer Conseils', en: 'Manage Tips' },
  'nav.users': { fr: 'Utilisateurs', en: 'Users' },
  'nav.darkMode': { fr: 'Mode sombre', en: 'Dark mode' },
  'nav.lightMode': { fr: 'Mode clair', en: 'Light mode' },
  'nav.logout': { fr: 'Déconnexion', en: 'Logout' },

  // Settings
  'settings.title': { fr: 'Paramètres ⚙️', en: 'Settings ⚙️' },
  'settings.subtitle': { fr: 'Gérez votre profil et les informations de votre logement', en: 'Manage your profile and housing information' },
  'settings.profile': { fr: 'Mon Profil', en: 'My Profile' },
  'settings.fullName': { fr: 'Nom complet', en: 'Full name' },
  'settings.email': { fr: 'Email', en: 'Email' },
  'settings.saveProfile': { fr: 'Sauvegarder le profil', en: 'Save profile' },
  'settings.activeMember': { fr: 'Membre actif', en: 'Active member' },
  'settings.housing': { fr: 'Mon Logement', en: 'My Housing' },
  'settings.housingType': { fr: 'Type de logement', en: 'Housing type' },
  'settings.surface': { fr: 'Surface (m²)', en: 'Surface (m²)' },
  'settings.heatingType': { fr: 'Type de chauffage', en: 'Heating type' },
  'settings.occupants': { fr: "Nombre d'occupants", en: 'Number of occupants' },
  'settings.insulation': { fr: 'Qualité isolation', en: 'Insulation quality' },
  'settings.saveHousing': { fr: 'Sauvegarder le logement', en: 'Save housing' },
  'settings.select': { fr: 'Sélectionner', en: 'Select' },
  'settings.security': { fr: 'Sécurité', en: 'Security' },
  'settings.signout': { fr: 'Se déconnecter', en: 'Sign out' },
  'settings.appearance': { fr: 'Apparence', en: 'Appearance' },
  'settings.theme': { fr: 'Thème', en: 'Theme' },
  'settings.light': { fr: 'Clair', en: 'Light' },
  'settings.dark': { fr: 'Sombre', en: 'Dark' },
  'settings.language': { fr: 'Langue', en: 'Language' },
  'settings.french': { fr: 'Français', en: 'French' },
  'settings.english': { fr: 'Anglais', en: 'English' },
  'settings.notifications': { fr: 'Notifications', en: 'Notifications' },
  'settings.emailNotifs': { fr: 'Notifications par email', en: 'Email notifications' },
  'settings.aiAlerts': { fr: 'Alertes IA', en: 'AI Alerts' },
  'settings.weeklyReport': { fr: 'Rapport hebdomadaire', en: 'Weekly report' },
  'settings.preferences': { fr: 'Préférences', en: 'Preferences' },
  'settings.profileUpdated': { fr: 'Profil mis à jour !', en: 'Profile updated!' },
  'settings.housingUpdated': { fr: 'Profil logement mis à jour !', en: 'Housing profile updated!' },
  'settings.dangerZone': { fr: 'Zone dangereuse', en: 'Danger zone' },
  'settings.deleteAccount': { fr: 'Supprimer le compte', en: 'Delete account' },
  'settings.user': { fr: 'Utilisateur', en: 'User' },

  // Colocation
  'coloc.title': { fr: 'Mode Colocation 🏠', en: 'Shared Housing 🏠' },
  'coloc.subtitle': { fr: 'Créez ou rejoignez un groupe pour partager vos éco-gestes en colocation', en: 'Create or join a group to share eco-actions' },
  'coloc.create': { fr: 'Créer un groupe', en: 'Create a group' },
  'coloc.createDesc': { fr: 'Invitez vos colocataires', en: 'Invite your roommates' },
  'coloc.join': { fr: 'Rejoindre un groupe', en: 'Join a group' },
  'coloc.joinDesc': { fr: "Avec un code d'invitation", en: 'With an invite code' },
  'coloc.groupName': { fr: 'Nom du groupe', en: 'Group name' },
  'coloc.groupNamePlaceholder': { fr: 'Ex: Appart Rue de la Paix', en: 'Ex: Downtown Apartment' },
  'coloc.createBtn': { fr: 'Créer', en: 'Create' },
  'coloc.cancel': { fr: 'Annuler', en: 'Cancel' },
  'coloc.inviteCode': { fr: "Code d'invitation", en: 'Invite code' },
  'coloc.inviteCodePlaceholder': { fr: 'Ex: a1b2c3d4', en: 'Ex: a1b2c3d4' },
  'coloc.joinBtn': { fr: 'Rejoindre', en: 'Join' },
  'coloc.inviteCodeLabel': { fr: "Code d'invitation", en: 'Invite code' },
  'coloc.copy': { fr: 'Copier', en: 'Copy' },
  'coloc.codeCopied': { fr: 'Code copié !', en: 'Code copied!' },
  'coloc.collectiveActions': { fr: 'Actions collectives', en: 'Collective actions' },
  'coloc.ranking': { fr: 'Classement', en: 'Ranking' },
  'coloc.member': { fr: 'Membre', en: 'Member' },
  'coloc.members': { fr: 'membres', en: 'members' },
  'coloc.action': { fr: 'action', en: 'action' },
  'coloc.actions': { fr: 'actions', en: 'actions' },
  'coloc.groupCreated': { fr: 'Groupe créé !', en: 'Group created!' },
  'coloc.invalidCode': { fr: 'Code invalide', en: 'Invalid code' },
  'coloc.joined': { fr: 'Vous avez rejoint le groupe !', en: 'You joined the group!' },
  'coloc.error': { fr: 'Erreur', en: 'Error' },
  'coloc.leaveGroup': { fr: 'Quitter le groupe', en: 'Leave group' },
  'coloc.leftGroup': { fr: 'Vous avez quitté le groupe', en: 'You left the group' },
};

const LanguageContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (key: string) => string }>({
  lang: 'fr',
  setLang: () => {},
  t: (key: string) => key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('ecohome-lang') as Lang) || 'fr';
    }
    return 'fr';
  });

  useEffect(() => {
    localStorage.setItem('ecohome-lang', lang);
  }, [lang]);

  const translate = (key: string) => t[key]?.[lang] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translate }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
