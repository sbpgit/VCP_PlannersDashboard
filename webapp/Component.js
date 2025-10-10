sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "vcp/vcplanner/model/models"
], (UIComponent, Device, models) => {
    "use strict";

    return UIComponent.extend("vcp.vcplanner.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // enable routing
            this.getRouter().initialize();
            
            var oRootPath = jQuery.sap.getModulePath("vcp.vcplanner");
            var oImageModel = new sap.ui.model.json.JSONModel({ path: oRootPath });
            this.setModel(oImageModel, "imageModel");
        }
    });
});