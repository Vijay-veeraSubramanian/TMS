/**
 * Indian GSTIN & Vahan Lookup Mock Utility
 * Provides realistic validation and data simulation for Indian transport compliance.
 */

// Format: 2 digits (state) + 5 chars (PAN) + 4 digits (PAN) + 1 char (PAN) + 1 digit (entity) + 'Z' + 1 checksum
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const STATE_CODES = {
  "33": "Tamil Nadu",
  "29": "Karnataka",
  "27": "Maharashtra",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "07": "Delhi",
  "24": "Gujarat",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "19": "West Bengal",
  "32": "Kerala",
  "23": "Madhya Pradesh",
};

// Known registry of mock entities for test GST numbers
const MOCK_GST_REGISTRY = {
  "33ABOCS3852N1ZQ": {
    legalName: "SRI ATHIRAH DEVELOPERS PRIVATE LIMITED",
    tradeName: "SRI ATHIRAH DEVELOPERS",
    gstin: "33ABOCS3852N1ZQ",
    state: "Tamil Nadu",
    stateCode: "33",
    registrationDate: "03/04/2021",
    taxpayerType: "Regular",
    businessType: "Works Contract, Supplier of Services, Others",
    status: "Active",
    address: "Chennai Sonalur Prathana Salai, Chengalpattu, Tamil Nadu 600127",
    city: "Chengalpattu",
    pincode: "600127",
    pan: "ABOCS3852N",
  },
  "33AAECE1234F1Z5": {
    legalName: "EVEREST TEXTILES PRIVATE LIMITED",
    tradeName: "EVEREST TEXTILES",
    gstin: "33AAECE1234F1Z5",
    state: "Tamil Nadu",
    stateCode: "33",
    registrationDate: "15/06/2018",
    taxpayerType: "Regular",
    businessType: "Manufacturer, Trader, Wholesale Textiles",
    status: "Active",
    address: "Plot 14, Guindy Industrial Estate, Chennai, Tamil Nadu 600032",
    city: "Chennai",
    pincode: "600032",
    pan: "AAECE1234F",
  },
  "33AAFCC5678K1Z2": {
    legalName: "COASTAL FOODS & BEVERAGES LIMITED",
    tradeName: "COASTAL FOODS",
    gstin: "33AAFCC5678K1Z2",
    state: "Tamil Nadu",
    stateCode: "33",
    registrationDate: "20/09/2019",
    taxpayerType: "Regular",
    businessType: "FMCG, Food Processing & Distribution",
    status: "Active",
    address: "No. 22, RS Puram, Coimbatore, Tamil Nadu 641002",
    city: "Coimbatore",
    pincode: "641002",
    pan: "AAFCC5678K",
  },
  "33ABGPA9988L1ZQ": {
    legalName: "NILGIRI AGRO EXPORTS PRIVATE LIMITED",
    tradeName: "NILGIRI AGRO",
    gstin: "33ABGPA9988L1ZQ",
    state: "Tamil Nadu",
    stateCode: "33",
    registrationDate: "11/02/2020",
    taxpayerType: "Regular",
    businessType: "Agro Commodities & Spices Export",
    status: "Active",
    address: "45 Market Road, Salem, Tamil Nadu 636001",
    city: "Salem",
    pincode: "636001",
    pan: "ABGPA9988L",
  },
};

/**
 * Simulates fetching business KYC from GST Portal
 * @param {string} gstin
 * @returns {Promise<object>}
 */
export const fetchGstDetails = (gstin) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const clean = (gstin || "").trim().toUpperCase();
      if (!clean) {
        return reject(new Error("Please enter a valid GST Number"));
      }

      if (clean.length !== 15) {
        return reject(new Error("GSTIN must be exactly 15 alphanumeric characters"));
      }

      if (MOCK_GST_REGISTRY[clean]) {
        return resolve({ success: true, data: MOCK_GST_REGISTRY[clean] });
      }

      // If not in known registry but valid format, dynamically generate plausible info
      const stateCode = clean.slice(0, 2);
      const stateName = STATE_CODES[stateCode] || "Tamil Nadu";
      const pan = clean.slice(2, 12);

      const dynamicData = {
        legalName: `${pan} LOGISTICS & TRADING ENTERPRISE`,
        tradeName: `${pan} LOGISTICS`,
        gstin: clean,
        state: stateName,
        stateCode,
        registrationDate: "12/08/2021",
        taxpayerType: "Regular",
        businessType: "Wholesale & Transport Logistics",
        status: "Active",
        address: `Commercial Complex, NH 44, ${stateName}`,
        city: stateName === "Tamil Nadu" ? "Chennai" : "Central Hub",
        pincode: stateCode === "33" ? "600001" : "560001",
        pan,
      };

      resolve({ success: true, data: dynamicData });
    }, 450);
  });
};

/**
 * Simulates fetching vehicle details from Vahan / Parivahan RTO Portal
 * @param {string} vehicleNo
 * @returns {Promise<object>}
 */
export const fetchVahanDetails = (vehicleNo) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const clean = (vehicleNo || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      if (!clean || clean.length < 8) {
        return reject(new Error("Please enter a valid vehicle registration number"));
      }

      resolve({
        success: true,
        data: {
          vehicleNo: vehicleNo.toUpperCase().trim(),
          ownerName: "TransLogix Fleet Division",
          registrationDate: "14/05/2022",
          chassisNumber: `MA1TA2${clean.slice(-6)}88`,
          engineNumber: `ENG${clean.slice(-5)}992`,
          pollutionPuc: { certNo: `PUC-${clean.slice(-4)}`, expiry: "2027-04-15", status: "Active" },
          insurance: { policyNo: `INS-HDFC-${clean.slice(-4)}`, expiry: "2027-03-30", status: "Active" },
          nationalPermit: { permitNo: `NP-TN-${clean.slice(-4)}`, expiry: "2028-01-10", status: "Active" },
          statePermit: { permitNo: `SP-TN-${clean.slice(-4)}`, expiry: "2027-08-25", status: "Active" },
          roadTax: { receiptNo: `TAX-${clean.slice(-4)}`, validUpto: "2027-12-31", status: "Active" },
          fitnessCertificate: { certNo: `FIT-${clean.slice(-4)}`, expiry: "2027-06-18", status: "Active" },
          vehicleClass: "HGV - Heavy Goods Vehicle",
          tyres: "12 Tyres",
          grossWeightKg: 28000,
          unladenWeightKg: 8500,
          carryingCapacityKg: 19500,
        },
      });
    }, 500);
  });
};
