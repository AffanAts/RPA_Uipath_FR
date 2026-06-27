function(element, input) {
    var resources = window.performance.getEntriesByType("resource");
    
    // 'input' di sini akan berisi nilai dari currentWidgetID (misal: "1501", lalu "1503", dst)
    var findURL = resources.filter(function(r) {
        return r.name.includes("getWidgetData") && r.name.includes("widgetID=" + input);
    });

    if (findURL.length > 0) {
        // Mengambil URL terakhir dan memotong untuk mendapatkan angka timestamp saja
        return findURL[findURL.length - 1].name.split("_=").pop();
    } else {
        return "NOT_FOUND";
    }
}