function(element, input) {
    var resources = window.performance.getEntriesByType("resource");
    var findURL = resources.filter(function(r) {
        return r.name.includes("getWidgetData") && r.name.includes("widgetID=1502");
    });

    if (findURL.length > 0) {
        var fullURL = findURL[findURL.length - 1].name;
        // Ambil wsId
        var wsId = fullURL.split("wsId=")[1].split("&")[0];
        // Ambil timestamp
        var timestamp = fullURL.split("_=").pop();
        
        // Kembalikan gabungan keduanya dengan pemisah "|"
        return wsId + "|" + timestamp;
    } else {
        return "NOT_FOUND";
    }
}