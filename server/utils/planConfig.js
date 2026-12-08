const PLAN_FEATURES = {
  trial:   { seatLimit: 1,  spendCap: 1,   conversationCap: 50,    liveChat: true,  analytics: false, removeBranding: false, crmIntegration: false },
  starter: { seatLimit: 2,  spendCap: 10,  conversationCap: 600,   liveChat: true,  analytics: false, removeBranding: false, crmIntegration: false },
  basic:   { seatLimit: 5,  spendCap: 25,  conversationCap: 1500,  liveChat: true,  analytics: true,  removeBranding: true,  crmIntegration: true  }, // "Growth" tier
  pro:     { seatLimit: 10, spendCap: 80,  conversationCap: 5000,  liveChat: true,  analytics: true,  removeBranding: true,  crmIntegration: true  }, // "Pro/Business" tier
};

function getPlanConfig(plan) {
  return PLAN_FEATURES[plan] || PLAN_FEATURES.trial;
}

function hasFeature(business, feature) {
  return !!getPlanConfig(business.plan)[feature];
}

module.exports = { PLAN_FEATURES, getPlanConfig, hasFeature };
