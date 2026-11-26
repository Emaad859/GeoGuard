const GEO_GUARD_DATA = {
  session: {
    rentalCompany: "Cape Peninsula Car Hire (sample partner)",
    vehicle: {
      name: "Toyota Corolla Cross",
      plate: "CA 123-456",
      fuel: "Petrol",
      transmission: "Automatic",
      seats: 5
    },
    startedAt: "2026-11-25T09:00:00",
    endsAt: "2026-11-28T09:00:00",
    rate: "KSH 6,500.00/day (sample)"
  },

  route: {
    from: "Cape Town International Airport",
    to: "V&A Waterfront, Cape Town CBD",
    distanceKm: 22.4,
    etaMin: 28,
    currentLocation: [-33.965, 18.571],
    fallbackPath: [
      [-33.9715, 18.6021],
      [-33.9685, 18.5790],
      [-33.9650, 18.5710],
      [-33.9580, 18.5530],
      [-33.9480, 18.5120],
      [-33.9350, 18.4680],
      [-33.9249, 18.4241]
    ]
  },

  riskZones: [
    {
      id: "jakes-gerwel",
      name: "Jakes Gerwel Drive (N2–Bofors Circle)",
      level: "red",
      center: [-33.973, 18.596],
      radiusM: 1400,
      category: "Smash-and-grab (vehicle)",
      incidentCount: 246,
      reportingPeriod: "2025/26 financial year",
      scope: "CCTV-detected incidents on this segment only",
      source: "City of Cape Town, \"Smash-and-grab trio busted\", 21 Sep 2026",
      verification: "City-published, CCTV-detected subset (not a full count)",
      lastUpdate: "2026-09-21",
      precautions: [
        "Keep doors locked and windows up while stationary in traffic.",
        "Keep valuables out of sight, not on passenger seats.",
        "Stay alert approaching this interchange, especially when slowing or stopped.",
        "Be alert for rock-throwing, concrete, road spikes or debris used to force vehicles to stop in slow traffic."
      ]
    },
    {
      id: "borcherds-quarry",
      name: "Borcherds Quarry Road (M22, bordering Nyanga)",
      level: "red",
      center: [-33.993, 18.618],
      radiusM: 1800,
      category: "Smash-and-grab / vehicle crime — reported shortcut/detour hotspot",
      incidentCount: "Not independently logged by Geo Guard — based on driver and local-media advisories",
      reportingPeriod: "Ongoing driver advisory, no fixed reporting period",
      scope: "Advisory covers the Borcherds Quarry Road corridor bordering Nyanga — not a confirmed per-incident count",
      source: "Local driver and route-safety advisories (user-supplied); not an official City of Cape Town or SANRAL dataset",
      verification: "Unverified against official statistics — treat as a driver-reported caution area",
      lastUpdate: "2026-11-26",
      precautions: [
        "Avoid using this road as a detour or shortcut away from the main airport route, even if a navigation app suggests it.",
        "Keep doors locked and windows up, especially when slowing for traffic.",
        "Prefer the direct N2 route over this road where possible."
      ]
    },
    {
      id: "r300-offramps",
      name: "R300 Off-Ramps (toward Bellville / Mitchells Plain)",
      level: "red",
      center: [-33.945, 18.648],
      radiusM: 2500,
      category: "Vehicle attacks and opportunistic crime at highway off-ramps and slipways",
      incidentCount: "Not independently logged by Geo Guard — based on driver and local-media advisories",
      reportingPeriod: "Ongoing driver advisory, no fixed reporting period",
      scope: "Advisory covers multiple R300 off-ramps and slipways toward Bellville and Mitchells Plain — not a single pinpoint location or confirmed count",
      source: "Local driver and route-safety advisories (user-supplied); not an official City of Cape Town or SANRAL dataset",
      verification: "Unverified against official statistics — treat as a driver-reported caution area",
      lastUpdate: "2026-11-26",
      precautions: [
        "Be alert when taking off-ramps toward Bellville or Mitchells Plain from the R300.",
        "Avoid stopping on off-ramps or slipways unless necessary.",
        "Keep valuables out of sight before exiting the highway."
      ]
    },
    {
      id: "n2-r300-corridor",
      name: "N2/R300 Priority Corridor (Jakes Gerwel–Baden Powell / AZ Berman–Van Riebeeck)",
      level: "orange",
      center: [-33.978, 18.615],
      radiusM: 2600,
      category: "Crime-related events (combined, multiple categories)",
      incidentCount: "621 (2023) · 564 (2024) · 362 (2025, partial year)",
      reportingPeriod: "2023–2025 (2025 figure not a full year)",
      scope: "Combined N2 + R300 priority area — not per-road or per-interchange counts",
      source: "Daily Maverick, citing SANRAL, 22 Aug 2025",
      verification: "Third-party reported, SANRAL-sourced figures",
      lastUpdate: "2025-08-22",
      precautions: [
        "Avoid stopping on the road shoulder in this corridor unless necessary.",
        "Keep this route in mind when planning airport transfer timing.",
        "Be alert for rock-throwing, concrete, road spikes or debris used to force vehicles to stop in slow or congested traffic.",
        "This is historical, area-level data — treat as general awareness, not a per-metre warning."
      ]
    }
  ],

  dangerShortcuts: [
    {
      id: "borcherds-quarry-shortcut",
      name: "Borcherds Quarry Road (M22) Detour",
      level: "red",
      fallbackPath: [
        [-33.972, 18.600],
        [-33.985, 18.612],
        [-34.000, 18.625],
        [-34.015, 18.635]
      ],
      category: "GPS-suggested detour/shortcut bordering Nyanga, a reported high-crime area",
      incidentCount: "Not independently logged by Geo Guard — based on driver and local-media advisories",
      reportingPeriod: "Ongoing driver advisory, no fixed reporting period",
      scope: "Advisory covers this road only — not an official per-road incident count",
      source: "Local driver and route-safety advisories (user-supplied); not an official City of Cape Town or SANRAL dataset",
      verification: "Unverified against official statistics — treat as a driver-reported caution area",
      lastUpdate: "2026-11-26",
      precautions: [
        "General navigation apps may suggest this as a detour — prefer the direct N2 route instead.",
        "Avoid this road after dark or when alone.",
        "Keep doors locked, windows up, and valuables out of sight."
      ]
    },
    {
      id: "jakes-gerwel-shortcut",
      name: "Jakes Gerwel Drive Shortcut (N2 ↔ Browns Farm / Philippi)",
      level: "red",
      originAddress: "Jakes Gerwel Drive & N2, Cape Town, South Africa",
      destinationAddress: "Bofors Circle, Philippi, Cape Town, South Africa",
      fallbackPath: [
        [-33.9715, 18.5990],
        [-33.9820, 18.5870],
        [-33.9890, 18.5720],
        [-33.9910, 18.5540]
      ],
      category: "GPS-suggested shortcut through a documented smash-and-grab hotspot",
      incidentCount: 246,
      reportingPeriod: "2025/26 financial year",
      scope: "CCTV-detected incidents on this segment only",
      source: "City of Cape Town, \"Smash-and-grab trio busted\", 21 Sep 2026",
      verification: "City-published, CCTV-detected subset (not a full count)",
      lastUpdate: "2026-09-21",
      precautions: [
        "General navigation apps may route you here to save a few minutes — prefer the N2 mainline instead.",
        "Avoid this route after dark or while stationary in slow traffic.",
        "Keep doors locked, windows up, and valuables out of sight."
      ]
    },
    {
      id: "az-berman-link-shortcut",
      name: "AZ Berman ↔ Van Riebeeck Link Road",
      level: "grey",
      originAddress: "AZ Berman Interchange, R300, Cape Town, South Africa",
      destinationAddress: "Van Riebeeck Interchange, R300, Cape Town, South Africa",
      fallbackPath: [
        [-33.9610, 18.6280],
        [-33.9700, 18.6190],
        [-33.9790, 18.6080]
      ],
      category: "Link road inside the broader N2/R300 priority corridor — no segment-specific count available",
      incidentCount: "Not independently available for this exact link road",
      reportingPeriod: "n/a",
      scope: "This road has no verified, road-specific incident count. It sits inside the combined N2/R300 priority area reported by SANRAL (621 in 2023, 564 in 2024, 362 in 2025 partial) — that figure covers the whole combined corridor and must not be read as this road's own count.",
      source: "Daily Maverick, citing SANRAL, 22 Aug 2025 (area-level corridor figure only, not road-specific)",
      verification: "No independent segment-level verification for this link road",
      lastUpdate: "2025-08-22",
      precautions: [
        "Treat as part of the broader N2/R300 monitored corridor — see Road Risk Intelligence for area-level context.",
        "Avoid stopping on the shoulder along this link road.",
        "Grey means insufficient segment-specific data, not that the road is confirmed safe."
      ]
    }
  ],

  sampleRoutes: [
    {
      id: "cbd",
      label: "V&A Waterfront (CBD)",
      options: [
        {
          id: "cbd-n2",
          label: "Via N2 mainline",
          routeType: "recommended",
          recommendedNote: "Default route — stays on the monitored N2 mainline.",
          distanceKm: 22.4,
          etaMin: 28,
          segments: [
            { name: "Airport Approach Road", level: "blue", path: [[-33.9715, 18.6021], [-33.9705, 18.5990]] },
            { name: "N2 Westbound", level: "blue", path: [[-33.9705, 18.5990], [-33.9650, 18.5710], [-33.9580, 18.5530]] },
            { name: "N2 near Jakes Gerwel Drive interchange", level: "red", matchedEntityId: "jakes-gerwel", path: [[-33.9580, 18.5530], [-33.9500, 18.5300]] },
            { name: "N2 Westbound toward CBD", level: "blue", path: [[-33.9500, 18.5300], [-33.9480, 18.5120], [-33.9350, 18.4680]] },
            { name: "Eastern Boulevard approach", level: "grey", path: [[-33.9350, 18.4680], [-33.9280, 18.4400]] },
            { name: "V&A Waterfront", level: "grey", path: [[-33.9280, 18.4400], [-33.9249, 18.4241]] }
          ]
        },
        {
          id: "cbd-shortcut",
          label: "Via Jakes Gerwel Drive (shortcut)",
          routeType: "shortcut",
          recommendedNote: "A few minutes faster, but passes directly through a documented high-risk road. A shorter route is not necessarily a safer one.",
          distanceKm: 19.8,
          etaMin: 24,
          segments: [
            { name: "Airport Approach Road", level: "blue", path: [[-33.9715, 18.6021], [-33.9705, 18.5990]] },
            { name: "N2 Westbound (short stretch)", level: "blue", divergent: true, path: [[-33.9705, 18.5990], [-33.9715, 18.5990]] },
            { name: "Jakes Gerwel Drive (N2 ↔ Philippi)", level: "red", divergent: true, matchedEntityId: "jakes-gerwel-shortcut", path: [[-33.9715, 18.5990], [-33.9820, 18.5870], [-33.9890, 18.5720], [-33.9910, 18.5540]] },
            { name: "Rejoining the N2 via Govan Mbeki Road", level: "grey", divergent: true, path: [[-33.9910, 18.5540], [-33.9500, 18.5300]] },
            { name: "N2 Westbound toward CBD", level: "blue", path: [[-33.9500, 18.5300], [-33.9480, 18.5120], [-33.9350, 18.4680]] },
            { name: "Eastern Boulevard approach", level: "grey", path: [[-33.9350, 18.4680], [-33.9280, 18.4400]] },
            { name: "V&A Waterfront", level: "grey", path: [[-33.9280, 18.4400], [-33.9249, 18.4241]] }
          ]
        }
      ]
    },
    {
      id: "campsbay",
      label: "Camps Bay",
      options: [
        {
          id: "campsbay-main",
          label: "Via M3 / Kloof Nek",
          routeType: "recommended",
          recommendedNote: "Only route offered — no documented risk data is currently linked to any segment of it.",
          distanceKm: 31.2,
          etaMin: 42,
          segments: [
            { name: "Airport Approach Road", level: "blue", path: [[-33.9715, 18.6021], [-33.9705, 18.5990]] },
            { name: "N2 Westbound", level: "blue", path: [[-33.9705, 18.5990], [-33.9580, 18.5530], [-33.9350, 18.4680]] },
            { name: "M3 Eastern Boulevard / Hospital Bend", level: "blue", path: [[-33.9350, 18.4680], [-33.9700, 18.4450], [-33.9850, 18.4250]] },
            { name: "Union Avenue / Kloof Nek Road", level: "grey", path: [[-33.9850, 18.4250], [-33.9600, 18.3950]] },
            { name: "Victoria Road (Camps Bay approach)", level: "grey", path: [[-33.9600, 18.3950], [-33.9550, 18.3800]] },
            { name: "Camps Bay", level: "grey", path: [[-33.9550, 18.3800], [-33.9510, 18.3775]] }
          ]
        }
      ]
    },
    {
      id: "n2r300",
      label: "Macassar (via N2/R300 corridor)",
      options: [
        {
          id: "n2r300-main",
          label: "Via N2/R300",
          routeType: "recommended",
          recommendedNote: "Only route offered — passes through the combined N2/R300 priority corridor for part of the journey.",
          distanceKm: 38.5,
          etaMin: 46,
          segments: [
            { name: "Airport Approach Road", level: "blue", path: [[-33.9715, 18.6021], [-33.9730, 18.6150]] },
            { name: "N2 Eastbound", level: "blue", path: [[-33.9730, 18.6150], [-33.9690, 18.6400]] },
            { name: "N2/R300 Priority Corridor", level: "orange", matchedEntityId: "n2-r300-corridor", path: [[-33.9690, 18.6400], [-33.9700, 18.6190], [-33.9790, 18.6080]] },
            { name: "AZ Berman ↔ Van Riebeeck Link Road", level: "grey", matchedEntityId: "az-berman-link-shortcut", path: [[-33.9790, 18.6080], [-33.9610, 18.6280]] },
            { name: "R300 continuing", level: "blue", path: [[-33.9610, 18.6280], [-33.9900, 18.6900]] },
            { name: "Local road into Macassar", level: "grey", path: [[-33.9900, 18.6900], [-34.0300, 18.7700]] }
          ]
        }
      ]
    }
  ],

  generalStats: [
    {
      title: "Highway assistance calls (all major highways)",
      value: "8,552 calls, of which 86 crime-related",
      period: "July 2025 – January 2026 (7 months)",
      scope: "All major highways citywide — not N2-only or R300-only",
      source: "City of Cape Town, \"The breakdown of highway safety interventions\", 24 Jan 2026"
    },
    {
      title: "Stationary/congested vehicle targeting on the N2",
      value: "Reported tactics include rock or concrete throwing, road spikes, debris placement, and opportunistic robbery of stopped or slow-moving vehicles",
      period: "Ongoing driver advisory, no fixed reporting period",
      scope: "General pattern reported along N2 congestion points citywide — not tied to one specific location",
      source: "Local driver and route-safety advisories (user-supplied); not an official City of Cape Town or SANRAL dataset"
    }
  ],

  emergencyContacts: [
    { id: "pecc", label: "PECC – City of Cape Town Emergency Centre", value: "021 480 7700", tel: "0214807700", note: "24-hour emergency contact" },
    { id: "cell", label: "Emergency (cellphone)", value: "112", tel: "112", note: "Works from any South African cellphone" },
    { id: "landline", label: "Emergency (landline)", value: "107", tel: "107", note: "City-listed landline emergency number" },
    { id: "roadside", label: "Roadside Assistance (rental partner)", value: "0800 000 000", tel: "0800000000", note: "Sample number — replace with real partner contact" }
  ],

  usefulLocations: [
    { category: "Hospitals", name: "Groote Schuur Hospital", address: "Main Rd, Observatory", distanceKm: 6.1 },
    { category: "Hospitals", name: "Netcare Christiaan Barnard Memorial Hospital", address: "Hertzog Blvd, Cape Town CBD", distanceKm: 1.8 },
    { category: "Police Stations", name: "Cape Town Central SAPS", address: "Buitenkant St, CBD", distanceKm: 2.0 },
    { category: "Police Stations", name: "Philippi SAPS", address: "Jakes Gerwel Dr, Philippi", distanceKm: 9.4 },
    { category: "Fuel Stations", name: "Engen N2 Gateway", address: "N2 Eastbound, near airport", distanceKm: 14.2 },
    { category: "Fuel Stations", name: "Shell Settlers Way", address: "Settlers Way, Mowbray", distanceKm: 4.3 },
    { category: "Rental Branches", name: "Cape Peninsula Car Hire – Airport Branch", address: "Cape Town International Airport", distanceKm: 0.3 }
  ]
};
