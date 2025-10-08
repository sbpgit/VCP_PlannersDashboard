sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel"
], function (Controller, MessageBox, JSONModel) {
    "use strict";

    return Controller.extend("vcp.vcplanner.controller.View1", {
        onInit: function () {
            var that = this;

            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/getfactorylocdesc", {
                success: function (oData) {
                    var oJSON = new JSONModel(oData);
                    that.byId("LocationSelect").setModel(oJSON, "locModel");
                    that.byId("productSelect").setModel(oJSON, "locModel");

                    // load initial Forecast card
                    that._loadForecastCard();
                    that.loadProcessAlertsCard();
                    that.loadDataAlertsCard();
                },
                error: function (oError) {
                    console.error("Read failed:", oError);
                }
            });
        },

        // -------------------
        // Load Forecast Data
        // -------------------
        _loadForecastCard: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/getForecastSnapshotLag", {
                success: function (oData) {
                    var chartData = that._prepareChartData(oData.results);
                    var oManifest = that._buildCardManifest(chartData, "Forecast Snapshot Lag Analysis", "Forecast", oData.results);
                    that._applyCardManifest("MyCardId2", oManifest);
                },
                error: function (oError) {
                    console.error("Read failed for forecast:", oError);
                    MessageBox.error("Failed to load forecast data: " + oError.message);
                }
            });
        },

        // -------------------
        // Load Assembly Data
        // -------------------
        _loadAssemblyCard: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/getAssemblySnapshotLag", {
                success: function (oData) {
                    var chartData = that._prepareChartData(oData.results);
                    var oManifest = that._buildCardManifest(chartData, "Assembly Snapshot Lag Analysis", "Assembly", oData.results);
                    that._applyCardManifest("MyCardId2", oManifest);
                },
                error: function (oError) {
                    console.error("Read failed for assembly:", oError);
                    MessageBox.error("Failed to load assembly data: " + oError.message);
                }
            });
        },

        // -------------------
        // Utility: transform data into chart format
        // -------------------
        _prepareChartData: function (aResults) {
            if (!aResults || aResults.length === 0) return [];

            var periodMap = {};
            aResults.forEach(function (item) {
                var period = item.YEAR_MONTH;
                if (!periodMap[period]) {
                    periodMap[period] = {
                        period: period,
                        lag1Values: [], lag2Values: [], lag3Values: [],
                        lag4Values: [], lag5Values: []
                    };
                }
                if (item.LAG1_CIR != null) periodMap[period].lag1Values.push(parseFloat(item.LAG1_CIR));
                if (item.LAG2_CIR != null) periodMap[period].lag2Values.push(parseFloat(item.LAG2_CIR));
                if (item.LAG3_CIR != null) periodMap[period].lag3Values.push(parseFloat(item.LAG3_CIR));
                if (item.LAG4_CIR != null) periodMap[period].lag4Values.push(parseFloat(item.LAG4_CIR));
                if (item.LAG5_CIR != null) periodMap[period].lag5Values.push(parseFloat(item.LAG5_CIR));
            });

            var chartData = [];
            Object.keys(periodMap).sort().forEach(function (period) {
                var data = periodMap[period];
                chartData.push({
                    period: period,
                    lag1: data.lag1Values.length ? data.lag1Values.reduce((a, b) => a + b, 0) / data.lag1Values.length : 0,
                    lag2: data.lag2Values.length ? data.lag2Values.reduce((a, b) => a + b, 0) / data.lag2Values.length : 0,
                    lag3: data.lag3Values.length ? data.lag3Values.reduce((a, b) => a + b, 0) / data.lag3Values.length : 0,
                    lag4: data.lag4Values.length ? data.lag4Values.reduce((a, b) => a + b, 0) / data.lag4Values.length : 0,
                    lag5: data.lag5Values.length ? data.lag5Values.reduce((a, b) => a + b, 0) / data.lag5Values.length : 0
                });
            });

            return chartData;
        },

        // -------------------
        // Utility: build card manifest
        // -------------------
        _buildCardManifest: function (chartData, sTitle, sSelected, oData) {
            return {
                "sap.app": {
                    "id": "vcp.v4card.forecast",
                    "type": "card",
                    "applicationVersion": { "version": "1.0.0" }
                },
                "sap.ui": {
                    "technology": "UI5",
                    "deviceTypes": { "desktop": true, "tablet": true, "phone": true }
                },
                "sap.card": {
                    "type": "Analytical",
                    "data": { "json": chartData },
                    "header": {
                        "type": "Numeric",
                        "title": sTitle,
                        "subTitle": "Comparison across lag periods",
                        "mainIndicator": {
                            "number": chartData.length,
                            "unit": "Periods",
                            "state": "Good"
                        },
                        "sideIndicators": [
                            { "title": "Total Records", "number": oData.length, "unit": "Records" },
                            { "title": "Unique Periods", "number": chartData.length, "unit": "Months" }
                        ]
                    },
                    "configuration": {
                        "filters": {
                            "Lag": {
                                "type": "ComboBox",
                                "label": "Dataset",
                                "value": sSelected, // either "Forecast" or "Assembly"
                                "item": {
                                    "path": "/",
                                    "template": {
                                        "key": "{text}",
                                        "title": "{text}"
                                    }
                                },
                                "data": {
                                    "json": [
                                        { "text": "Forecast" },
                                        { "text": "Assembly" }
                                    ]
                                }
                            }
                        }
                    },
                    "content": {
                        "chartType": "column",
                        "title": { "text": sTitle },
                        "legend": { "visible": true },
                        "data": { "path": "/" },
                        "dimensions": [
                            { "label": "Period", "value": "{period}" }
                        ],
                        "measures": [
                            { "label": "Lag 1", "value": "{lag1}" },
                            { "label": "Lag 2", "value": "{lag2}" },
                            { "label": "Lag 3", "value": "{lag3}" },
                            { "label": "Lag 4", "value": "{lag4}" },
                            { "label": "Lag 5", "value": "{lag5}" }
                        ],
                        "feeds": [
                            { "uid": "categoryAxis", "type": "Dimension", "values": ["Period"] },
                            { "uid": "valueAxis", "type": "Measure", "values": ["Lag 1", "Lag 2", "Lag 3", "Lag 4", "Lag 5"] }
                        ]
                    }
                }
            };
        },

        // -------------------
        // Utility: apply manifest and attach filter change
        // -------------------
        _applyCardManifest: function (sCardId, oManifest) {
            var oCard = this.byId(sCardId);
            if (oCard) {
                oCard.setManifest(oManifest);

                // attach configurationChange instead of filterChange
                oCard.detachConfigurationChange(this.onFilterChange, this);
                oCard.attachConfigurationChange(this.onFilterChange, this);
            }
        },


        // -------------------
        // Event: filter change
        // -------------------
        onFilterChange: function (oEvent) {
            var mChanges = oEvent.getParameters().changes;
            if (mChanges && mChanges["/sap.card/configuration/filters/Lag/value"]) {
                var selected = mChanges["/sap.card/configuration/filters/Lag/value"];
                console.log("Dropdown changed:", selected);

                if (selected === "Forecast") {
                    this._loadForecastCard();
                } else if (selected === "Assembly") {
                    this._loadAssemblyCard();
                }
            }
        },






        loadProcessAlertsCard: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();
            var sServiceUrl = oModel.sServiceUrl;

            // Check if we have a valid cached token
            if (window._globalAlertToken && window._globalAlertsUrl && window._globalTokenExpiry && window._globalTokenExpiry > new Date().getTime()) {
                console.log("Using cached token and URL");
                that._makeAlertsCall(window._globalAlertsUrl, window._globalAlertToken);
                return;
            }

            // Get new token using oModel.read()
            console.log("=== START getAlertToken Call ===");

            oModel.read("/getAlertToken", {
                success: function (oData, response) {
                    console.log("=== SUCCESS: Raw Token Response ===");
                    console.log("Full response:", oData);

                    // Handle different response structures
                    var tokenData = oData;
                    var baseUrl, authHeader;

                    // Check if getAlertToken is a nested object
                    if (oData.getAlertToken) {
                        tokenData = oData.getAlertToken;
                        baseUrl = tokenData.baseUrl;
                        authHeader = tokenData.auth;
                    } else if (oData.d && oData.d.getAlertToken) {
                        tokenData = oData.d.getAlertToken;
                        baseUrl = tokenData.baseUrl;
                        authHeader = tokenData.auth;
                    } else if (oData.d) {
                        tokenData = oData.d;
                        baseUrl = tokenData.baseUrl;
                        authHeader = tokenData.auth;
                    } else {
                        baseUrl = tokenData.baseUrl;
                        authHeader = tokenData.auth;
                    }

                    console.log("Base URL:", baseUrl);
                    console.log("Raw auth header:", authHeader);

                    // Extract just the token from "Bearer <token>" format
                    var token = null;
                    if (authHeader && authHeader.startsWith("Bearer ")) {
                        token = authHeader.substring(7);
                        console.log("Extracted token length:", token.length);
                    }

                    console.log("Found Base URL:", baseUrl);
                    console.log("Found Token:", token ? "Yes" : "No");

                    // Construct the full alerts URL: baseUrl + "/catalog/getPlannerAlerts"
                    var fullAlertsUrl = null;
                    if (baseUrl) {
                        fullAlertsUrl = baseUrl + "/catalog/getPlannerAlerts";
                        console.log("Constructed full alerts URL:", fullAlertsUrl);

                        // Store in global variables
                        window._globalAlertsUrl = fullAlertsUrl;
                        window._globalAlertToken = token;
                        window._globalTokenExpiry = new Date().getTime() + (60 * 60 * 1000);
                    } else {
                        console.error("Base URL not found in token response");
                        // Fallback
                        fullAlertsUrl = sServiceUrl + "/catalog/getPlannerAlerts";
                    }

                    that._makeAlertsCall(fullAlertsUrl, token);
                },
                error: function (oError) {
                    console.error("=== ERROR: getAlertToken Failed ===");
                    console.error("Error:", oError);

                    // Fallback
                    var fallbackUrl = sServiceUrl + "/catalog/getPlannerAlerts";
                    that._makeAlertsCall(fallbackUrl, null);
                }
            });
        },

        // Helper function to extract token data from various OData response structures
        _extractTokenDataFromOData: function (oData) {
            console.log("Extracting from OData response:", oData);

            // Handle different OData response structures
            if (oData.results && oData.results.length > 0) {
                return oData.results[0]; // OData V2 with results array
            } else if (oData.value && oData.value.length > 0) {
                return oData.value[0]; // OData V4 with value array
            } else if (oData.d) {
                if (oData.d.results && oData.d.results.length > 0) {
                    return oData.d.results[0]; // OData V2 with d.results
                } else if (oData.d.getAlertToken) {
                    return oData.d.getAlertToken; // Function import result
                } else if (oData.d.value && oData.d.value.length > 0) {
                    return oData.d.value[0]; // OData V4 with d.value
                } else {
                    return oData.d; // Direct d object
                }
            } else if (typeof oData === 'object' && oData !== null) {
                return oData; // Direct object
            }

            console.warn("Unexpected response structure:", oData);
            return oData; // Return as-is
        },

        _makeAlertsCall: function (alertsUrl, token) {
            var that = this;

            // Try different endpoint variations
            var endpointVariations = [
                '/catalog/getPlannerAlerts'

            ];

            // Function to try a specific endpoint
            var tryEndpoint = function (index) {
                if (index >= endpointVariations.length) {
                    // All variations failed
                    console.error("All endpoint variations failed");
                    sap.m.MessageBox.error("Failed to load process alerts: Endpoint not found");
                    return;
                }

                var endpoint = endpointVariations[index];
                var fullAlertsUrl = alertsUrl;

                console.log("=== Trying Endpoint ===");
                console.log("Full URL:", fullAlertsUrl);
                console.log("Token available:", !!token);

                var requestHeaders = {
                    "Accept": "application/json",
                    "Content-Type": "application/json"
                };

                // Add authorization header only if token exists - REMOVE x-csrf-token for CORS
                if (token) {
                    requestHeaders["Authorization"] = "Bearer " + token;
                    console.log("Added Authorization header, skipping x-csrf-token for CORS");
                }

                $.ajax({
                    url: fullAlertsUrl,
                    type: "GET",
                    dataType: "json",
                    headers: requestHeaders,
                    success: function (oData) {
                        console.log("=== SUCCESS: Alerts Data ===");
                        console.log("Alerts response:", oData);
                        that._processAlertsData(oData);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        console.error("=== Endpoint failed:", endpoint);
                        console.error("Status:", jqXHR.status, jqXHR.statusText);


                    }
                });
            };

            // Start trying endpoints
            tryEndpoint(0);
        },

        _handleFinalError: function (token, alertsUrl, jqXHR, errorThrown) {
            var that = this;
            console.error("Final error handling");

            // If using cached token failed, clear cache and retry without token
            if (token && window._globalAlertToken) {
                console.log("Cached token might be invalid, clearing cache...");
                window._globalAlertToken = null;
                window._globalAlertsUrl = null;
                window._globalTokenExpiry = null;

                // Retry without token using base service URL
                var sServiceUrl = that.getOwnerComponent().getModel().sServiceUrl;
                that._makeAlertsCall(sServiceUrl, null);
            } else {
                var errorMsg = "Failed to load process alerts: ";



                sap.m.MessageBox.error(errorMsg);
            }
        },



        _processAlertsData: function (oData) {
            var that = this;

            // Handle various response formats
            var results = oData.results || oData.value || oData.d?.results || oData.d?.value || [];

            // If it's a direct array, use it
            if (Array.isArray(oData)) {
                results = oData;
            }

            if (!results || results.length === 0) {
                console.log("No alerts found");
                that._showEmptyAlertsCard();
                return;
            }

            console.log("Raw alerts data:", results);

            // Filter alerts based on APPL = "VCPLANNER" and specific MSGGRP
            var processAlerts = results.filter(function (item) {
                return item.APPL === "VCPLANNER" &&
                    (item.MSGGRP === "DATA" || item.MSGGRP === "PROCESS_JOBS");
            });

            console.log("Filtered process alerts:", processAlerts);

            // If no filtered alerts, show empty state
            if (processAlerts.length === 0) {
                console.log("No VCPLANNER alerts found");
                that._showEmptyAlertsCard();
                return;
            }

            // Group by message group (category)
            var alertCounts = {
                data: { total: 0, success: 0, warning: 0, error: 0 },
                processJobs: { total: 0, success: 0, warning: 0, error: 0 },
                interface: { total: 0, success: 0, warning: 0, error: 0 },
                forecast: { total: 0, success: 0, warning: 0, error: 0 }
            };

            processAlerts.forEach(function (alert) {
                var msgGrp = alert.MSGGRP || "";
                var msgText = alert.MSGTXT || "";

                // Determine category based on MSGGRP
                if (msgGrp === "DATA") {
                    alertCounts.data.total++;
                    alertCounts.data.success += alert.SUCCESS_COUNT || 0;
                    alertCounts.data.warning += alert.WARNING_COUNT || 0;
                    alertCounts.data.error += alert.ERROR_COUNT || 0;
                } else if (msgGrp === "PROCESS_JOBS") {
                    alertCounts.processJobs.total++;
                    alertCounts.processJobs.success += alert.SUCCESS_COUNT || 0;
                    alertCounts.processJobs.warning += alert.WARNING_COUNT || 0;
                    alertCounts.processJobs.error += alert.ERROR_COUNT || 0;
                }

                // Additional categorization based on message text if needed
                if (msgText.includes("INTERFACE")) {
                    alertCounts.interface.total++;
                    alertCounts.interface.success += alert.SUCCESS_COUNT || 0;
                    alertCounts.interface.warning += alert.WARNING_COUNT || 0;
                    alertCounts.interface.error += alert.ERROR_COUNT || 0;
                } else if (msgText.includes("Forecast")) {
                    alertCounts.forecast.total++;
                    alertCounts.forecast.success += alert.SUCCESS_COUNT || 0;
                    alertCounts.forecast.warning += alert.WARNING_COUNT || 0;
                    alertCounts.forecast.error += alert.ERROR_COUNT || 0;
                }
            });

            // Helper to ensure values are numbers
            var safeNumber = function (val) {
                return typeof val === "number" ? val : 0;
            };

            var processCardData = [
                // {
                //     category: "Data Changes",
                //     count: safeNumber(alertCounts.data.total),
                //     success: safeNumber(alertCounts.data.success),
                //     warning: safeNumber(alertCounts.data.warning),
                //     error: safeNumber(alertCounts.data.error),
                //     icon: "sap-icon://database"
                // },
                {
                    category: "Process Jobs",
                    count: safeNumber(alertCounts.processJobs.total),
                    success: safeNumber(alertCounts.processJobs.success),
                    warning: safeNumber(alertCounts.processJobs.warning),
                    error: safeNumber(alertCounts.processJobs.error),
                    icon: "sap-icon://process"
                },
                {
                    category: "Interface",
                    count: safeNumber(alertCounts.interface.total),
                    success: safeNumber(alertCounts.interface.success),
                    warning: safeNumber(alertCounts.interface.warning),
                    error: safeNumber(alertCounts.interface.error),
                    icon: "sap-icon://connected"
                },
                {
                    category: "Forecast",
                    count: safeNumber(alertCounts.forecast.total),
                    success: safeNumber(alertCounts.forecast.success),
                    warning: safeNumber(alertCounts.forecast.warning),
                    error: safeNumber(alertCounts.forecast.error),
                    icon: "sap-icon://trend-up"
                }
            ].filter(function (item) {
                return item.count > 0; // Only show categories with alerts
            });

            console.log("Process card data:", processCardData);

            // If no data, show empty state
            if (processCardData.length === 0) {
                that._showEmptyAlertsCard();
                return;
            }

            var oProcessAlertsManifest = {
                "sap.app": {
                    "id": "vcp.v4card.processalerts",
                    "type": "card",
                    "applicationVersion": { "version": "1.0.0" }
                },
                "sap.ui": {
                    "technology": "UI5",
                    "deviceTypes": { "desktop": true, "tablet": true, "phone": true }
                },
                "sap.card": {
                    "type": "List",
                    "data": { "json": processCardData,
                          "configuration": {
                            "parameters": {
                                "visibleItems": {
                                    "value": 5
                                }
                            }
      
                        }
                     },
                   

                    "header": {
                        "type": "Default",
                        "title": "Process Alerts",
                        "subTitle": "System process status overview",
                        
                    },
                    "content": {
                        "data": { "path": "/" },
                          
                        "item": {
                            "title": "{category}",
                            "description": "{count} alert(s)",
                            "icon": { "src": "{icon}" },
                            "info": {
                                "value": "✓ {success} | ⚠ {warning} | ✗ {error}",
                                "state": "{= parseInt(${error}) > 0 ? 'Error' : parseInt(${warning}) > 0 ? 'Warning' : 'Success'}"
                                
                               
                            }
                        },
                    },
                    
                }
            };

            var oCard = that.byId("MyCardId");
            if (oCard) {
                oCard.setManifest(oProcessAlertsManifest);
                console.log("Process Alerts card manifest set successfully");
            } else {
                console.error("Process Alerts card not found");
            }
        },

        _showEmptyAlertsCard: function() {
            var that = this;
            var oEmptyManifest = {
                "sap.app": {
                    "id": "vcp.v4card.processalerts.empty",
                    "type": "card",
                    "applicationVersion": { "version": "1.0.0" }
                },
                "sap.ui": {
                    "technology": "UI5",
                    "deviceTypes": { "desktop": true, "tablet": true, "phone": true }
                },
                "sap.card": {
                    "type": "List",
                    "header": {
                        "type": "Default",
                        "title": "Process Alerts",
                        "subTitle": "No active alerts found"
                    },
                    "content": {
                        "item": {
                            "title": "No alerts",
                            "description": "All systems are running normally",
                            "icon": { "src": "sap-icon://accept" }
                        }
                    }
                }
            };

            var oCard = that.byId("MyCardId1");
            if (oCard) {
                oCard.setManifest(oEmptyManifest);
                console.log("Empty alerts card set");
            }
        },


        // Global variables to store token and URL (shared between both cards)

        // Function to load Data Alerts card (second card)
      
        loadDataAlertsCard: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();
            var sServiceUrl = oModel.sServiceUrl;

            // Check if we have a valid cached token
            if (window._globalAlertToken && window._globalAlertsUrl && window._globalTokenExpiry && window._globalTokenExpiry > new Date().getTime()) {
                console.log("Using cached token and URL for Data Alerts");
                that._makeDataAlertsCall(window._globalAlertsUrl, window._globalAlertToken);
                return;
            }

            // Get new token using oModel.read() if not cached
            console.log("=== START getAlertToken Call for Data Alerts ===");

            oModel.read("/getAlertToken", {
                success: function (oData, response) {
                    console.log("=== SUCCESS: Raw Token Response for Data Alerts ===");
                    console.log("Full response:", oData);

                    // Extract token data - handle OData response structure
                    var tokenData = oData;

                    // If it's an OData response with results/value, extract accordingly
                    if (oData.results) {
                        tokenData = oData.results[0] || oData.results;
                    } else if (oData.value) {
                        tokenData = oData.value[0] || oData.value;
                    } else if (oData.d && oData.d.results) {
                        tokenData = oData.d.results[0] || oData.d.results;
                    } else if (oData.d && oData.d.getAlertToken) {
                        tokenData = oData.d.getAlertToken;
                    } else if (oData.d) {
                        tokenData = oData.d;
                    }

                    console.log("Token data:", tokenData);

                    // Extract URL and token from the specific properties
                    var baseUrl = tokenData.baseUrl || tokenData.getAlertToken?.baseUrl;
                    var authHeader = tokenData.auth || tokenData.getAlertToken?.auth;

                    console.log("Base URL:", baseUrl);
                    console.log("Raw auth header:", authHeader);

                    // Extract just the token from "Bearer <token>" format
                    var token = null;
                    if (authHeader && authHeader.startsWith("Bearer ")) {
                        token = authHeader.substring(7);
                        console.log("Extracted token length:", token.length);
                    }

                    console.log("Found Base URL:", baseUrl);
                    console.log("Found Token:", token ? "Yes" : "No");

                    // Construct the full alerts URL
                    var fullAlertsUrl = null;
                    if (baseUrl) {
                        fullAlertsUrl = baseUrl + "/catalog/getPlannerAlerts";
                        console.log("Constructed full alerts URL for Data Alerts:", fullAlertsUrl);

                        // Store in global variables
                        window._globalAlertsUrl = fullAlertsUrl;
                        window._globalAlertToken = token;
                        window._globalTokenExpiry = new Date().getTime() + (60 * 60 * 1000);
                    } else {
                        console.error("Base URL not found in token response");
                        fullAlertsUrl = sServiceUrl + "/catalog/getPlannerAlerts";
                    }

                    that._makeDataAlertsCall(fullAlertsUrl, token);
                },
                error: function (oError) {
                    console.error("=== ERROR: getAlertToken Failed for Data Alerts ===");
                    console.error("Error:", oError);

                    // Fallback
                    var fallbackUrl = sServiceUrl + "/catalog/getPlannerAlerts";
                    that._makeDataAlertsCall(fallbackUrl, null);
                }
            });
        },

        _makeDataAlertsCall: function (fullAlertsUrl, token) {
            var that = this;

            console.log("=== Making Data Alerts Call ===");
            console.log("Full URL:", fullAlertsUrl);
            console.log("Token available:", !!token);

            var requestHeaders = {
                "Accept": "application/json",
                "Content-Type": "application/json"
            };

            // Add authorization header only if token exists
            if (token) {
                requestHeaders["Authorization"] = "Bearer " + token;
                console.log("Added Authorization header for Data Alerts");
            }

            // Use $.ajax for the external service call
            $.ajax({
                url: fullAlertsUrl,
                type: "GET",
                dataType: "json",
                headers: requestHeaders,
                success: function (oData) {
                    console.log("=== SUCCESS: Data Alerts Data ===");
                    console.log("Data Alerts response:", oData);
                    that._processDataAlertsData(oData);
                },
                error: function (jqXHR, textStatus, errorThrown) {
                    console.error("=== ERROR: Data Alerts Call Failed ===");
                    console.error("URL:", fullAlertsUrl);
                    console.error("Status:", jqXHR.status, jqXHR.statusText);

                    // If using cached token failed, clear cache and retry without token
                    if (token && window._globalAlertToken) {
                        console.log("Cached token might be invalid, clearing cache...");
                        window._globalAlertToken = null;
                        window._globalAlertsUrl = null;
                        window._globalTokenExpiry = null;

                        // Retry without token
                        that._makeDataAlertsCall(fullAlertsUrl, null);
                    } else {
                        var errorMsg = "Failed to load data alerts: ";
                        if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                            errorMsg += jqXHR.responseJSON.error.message || JSON.stringify(jqXHR.responseJSON.error);
                        } else {
                            errorMsg += errorThrown || "Unknown error";
                        }

                        sap.m.MessageBox.error(errorMsg);
                    }
                }
            });
        },

        _processDataAlertsData: function (oData) {
            var that = this;

            // Handle various response formats
            var results = oData.results || oData.value || oData.d?.results || oData.d?.value || [];

            // If it's a direct array, use it
            if (Array.isArray(oData)) {
                results = oData;
            }

            if (!results || results.length === 0) {
                console.log("No data alerts found");
                that._showEmptyDataAlertsCard();
                return;
            }

            console.log("Raw data alerts:", results);

            // Filter for VCPLANNER application and DATA messages
            var dataAlerts = results.filter(function (item) {
                return item.APPL === "VCPLANNER" &&
                    (item.MSGGRP === "DATA" || item.MSGTXT === "PROCESS_CORE");
            });

            console.log("Filtered data alerts:", dataAlerts);

            // If no filtered alerts, show empty state
            if (dataAlerts.length === 0) {
                console.log("No VCPLANNER data alerts found");
                that._showEmptyDataAlertsCard();
                return;
            }

            // Transform data for the card
            var cardData = dataAlerts.map(function (alert) {
                var title = "";
                var description = alert.MSGTXT || alert.MOSTLY || "";
                var icon = "sap-icon://message-information";
                var state = "Information";

                // Determine title and styling based on message content
                if (alert.MSGGRP === "DATA") {
                    // title = "Data Alert";
                    // icon = "sap-icon://database";

                    // Check for specific patterns in the description
                    if (description.includes("Forecast") && description.includes("greater than")) {
                        title = "Forecast Alert";
                        state = "Error";
                    } else if (description.includes("Prioritization") || description.includes("Prioritization")) {
                        title = "Priority Change";
                        state = "Warning";
                    }
                } else if (alert.MSGTXT === "PROCESS_CORE") {
                    title = "Process Update";
                    icon = "sap-icon://process";
                    state = "Success";
                }

                return {
                    title: title,
                    description: description,
                    icon: icon,
                    state: state,
                    timestamp: alert.TIMESTAMP || new Date().toISOString()
                };
            });

            console.log("Transformed card data:", cardData);

            // Create card manifest for Data Alerts
            var oDataAlertsManifest = {
                "sap.app": {
                    "id": "vcp.v4card.dataalerts",
                    "type": "card",
                    "applicationVersion": { "version": "1.0.0" }
                },
                "sap.ui": {
                    "technology": "UI5",
                    "deviceTypes": { "desktop": true, "tablet": true, "phone": true }
                },
                "sap.card": {
                    "type": "List",
                    "data": {
                        "json": cardData,
                        "configuration": {
                            "parameters": {
                                "visibleItems": {
                                    "value": 5
                                }
                            }
                        }

                    },
                    "header": {
                        "type": "Default",
                        "title": "Data Alerts",
                        "subTitle": "System alerts and notifications",
                        "status": {
                            "text": "{= format.text(${i18n>CARD.COUNT_X_OF_Y}, [${parameters>/visibleItems}, ${/value}.length]) }"
                        }

                    },
                    "content": {
                        "data": { "path": "/" },
                        "maxItems": 5,
                        "item": {
                            "title": "{title}",
                            "description": "{description}",
                            "icon": { "src": "{icon}" },
                            "info": {
                                "state": "{state}"
                            }
                        },

                    },
                    "footer": {
                        "paginator": {
                            "pageSize": 5
                        }
                    }
                }
            };

            // Set the manifest to the second card
            var oCard = that.byId("MyCardId1");
            if (oCard) {
                oCard.setManifest(oDataAlertsManifest);


                // Add CSS class after rendering
                // oCard.addEventDelegate({
                //     onAfterRendering: function () {
                //         var oCardDom = oCard.getDomRef();
                //         if (oCardDom) {
                //             oCardDom.classList.add("scrollable-card");
                //         }
                //     }
                // });
                console.log("Data Alerts card manifest set successfully");
            }
        },

        _showEmptyDataAlertsCard: function () {
            var that = this;
            var oEmptyManifest = {
                "sap.app": {
                    "id": "vcp.v4card.dataalerts.empty",
                    "type": "card",
                    "applicationVersion": { "version": "1.0.0" }
                },
                "sap.ui": {
                    "technology": "UI5",
                    "deviceTypes": { "desktop": true, "tablet": true, "phone": true }
                },
                "sap.card": {
                    "type": "List",
                    "header": {
                        "type": "Default",
                        "title": "Data Alerts",
                        "subTitle": "No recent data alerts"
                    },
                    "content": {
                        "item": {
                            "title": "No alerts",
                            "description": "No data alerts found",
                            "icon": { "src": "sap-icon://accept" }
                        }
                    }
                }
            };

            var oCard = that.byId("MyCardId1");
            if (oCard) {
                oCard.setManifest(oEmptyManifest);
                console.log("Empty data alerts card set");
            }
        },
        // onAfterRendering: function () {
        //     var container = that.byId("cardContainer").getDomRef();
        //     container.style.maxHeight = "300px";
        //     container.style.overflowY = "auto";
        // },

        // Helper function to clear global token cache
        clearAlertTokenCache: function () {
            window._globalAlertToken = null;
            window._globalAlertsUrl = null;
            window._globalTokenExpiry = null;
            console.log("Alert token cache cleared");
        }
    });
});
