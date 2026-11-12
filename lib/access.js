/* Adaptateur d'accès du prototype. Masquage d'interface, jamais une sécurité réelle. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.CapsoAccess = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const DEMO_CODE = 'CAPSO-DEMO';
    // Contrat remplaçable : getSession(), signIn(credentials), signOut(), tous asynchrones.
    // En production, l'identité et l'autorisation des données devront être vérifiées côté serveur.
    function createDemoProvider() {
        let session = null;
        return {
            kind: 'demo',
            async getSession() { return session; },
            async signIn({code}) {
                if (code !== DEMO_CODE) throw new Error('Code de démonstration incorrect.');
                session = Object.freeze({role: 'direction', demonstration: true});
                return session;
            },
            async signOut() { session = null; }
        };
    }
    return {DEMO_CODE, createDemoProvider};
});
