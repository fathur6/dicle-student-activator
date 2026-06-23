function doGet(e) {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Öğrenci Harekete Geçirici')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name);
}

function generateID_() {
  return Utilities.getUuid().substring(0, 8);
}

function dt_() {
  return new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
}

// ─── KURULUM ───────────────────────────────────────────────
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = {
    'Ogrenciler': ['ID', 'Ad', 'Email', 'Durum', 'Puan', 'KayitTarihi'],
    'Stratejiler': ['ID', 'Baslik', 'Aciklama', 'Tip', 'HedefDurum', 'OlusturmaTarihi'],
    'Tesvikler': ['ID', 'Baslik', 'Aciklama', 'Puan', 'Stok', 'Aktif', 'OlusturmaTarihi'],
    'GeriBildirimler': ['ID', 'OgrenciID', 'StratejiID', 'Puan', 'Yorum', 'Tarih'],
    'Buluslar': ['ID', 'OgrenciID', 'Baslik', 'Aciklama', 'HazDerecesi', 'Tarih']
  };
  for (var name in sheets) {
    var s = ss.getSheetByName(name);
    if (s) ss.deleteSheet(s);
    var sh = ss.insertSheet(name);
    sh.appendRow(sheets[name]);
    sh.setFrozenRows(1);
  }
  return 'Kurulum tamamlandı. Tüm sekmeler oluşturuldu.';
}

// ─── ÖĞRENCİ ───────────────────────────────────────────────
function loginOgrenci(ad, email) {
  var sheet = getSheet_('Ogrenciler');
  if (!sheet) return { error: 'Ogrenciler sekmesi bulunamadı. Önce setup() çalıştırın.' };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][2] && data[i][2].toString().trim().toLowerCase() === email.trim().toLowerCase()) {
      return { id: data[i][0], ad: data[i][1], email: data[i][2], durum: data[i][3], puan: Number(data[i][4]) || 0, yeni: false };
    }
  }
  var id = generateID_();
  sheet.appendRow([id, ad, email, 'Pasif', 0, dt_()]);
  return { id: id, ad: ad, email: email, durum: 'Pasif', puan: 0, yeni: true };
}

function getOgrenciOzet(ogrenciId) {
  var sheet = getSheet_('Ogrenciler');
  if (!sheet) return { error: true };
  var data = sheet.getDataRange().getValues();
  var ogrenci = null;
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === ogrenciId) { ogrenci = data[i]; break; }
  }
  if (!ogrenci) return { error: true };

  var gbSheet = getSheet_('GeriBildirimler');
  var gbCount = 0;
  if (gbSheet) {
    var gbData = gbSheet.getDataRange().getValues();
    for (var j = 1; j < gbData.length; j++) { if (gbData[j][1] === ogrenciId) gbCount++; }
  }

  var blSheet = getSheet_('Buluslar');
  var blCount = 0;
  if (blSheet) {
    var blData = blSheet.getDataRange().getValues();
    for (var k = 1; k < blData.length; k++) { if (blData[k][1] === ogrenciId) blCount++; }
  }

  return { ad: ogrenci[1], durum: ogrenci[3], puan: Number(ogrenci[4]) || 0, geriBildirimSayisi: gbCount, bulusSayisi: blCount };
}

// ─── TEŞVİKLER ─────────────────────────────────────────────
function getTesvikler() {
  var sheet = getSheet_('Tesvikler');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][5] === true || data[i][5] === 'TRUE' || data[i][5] === 1) {
      list.push({ id: data[i][0], baslik: data[i][1], aciklama: data[i][2], puan: Number(data[i][3]) || 0, stok: Number(data[i][4]) || 0 });
    }
  }
  return list;
}

function hakEtTesvik(tesvikId, ogrenciId) {
  var tSheet = getSheet_('Tesvikler');
  if (!tSheet) return { error: true };
  var tData = tSheet.getDataRange().getValues();
  var row = -1;
  for (var i = 1; i < tData.length; i++) {
    if (tData[i][0] === tesvikId) { row = i + 1; var stok = Number(tData[i][4]) || 0; break; }
  }
  if (row === -1) return { error: true, mesaj: 'Teşvik bulunamadı.' };
  if (stok <= 0) return { error: true, mesaj: 'Bu teşvik tükendi.' };
  tSheet.getRange(row, 5).setValue(stok - 1);

  var oSheet = getSheet_('Ogrenciler');
  if (oSheet) {
    var oData = oSheet.getDataRange().getValues();
    for (var j = 1; j < oData.length; j++) {
      if (oData[j][0] === ogrenciId) {
        var mevcutPuan = Number(oData[j][4]) || 0;
        var yeniPuan = mevcutPuan + (Number(tData[row - 2][3]) || 0);
        oSheet.getRange(j + 1, 5).setValue(yeniPuan);
        if (oData[j][3] === 'Pasif') oSheet.getRange(j + 1, 4).setValue('Harekete Geçti');
        return { basarili: true, yeniPuan: yeniPuan };
      }
    }
  }
  return { error: true, mesaj: 'Öğrenci bulunamadı.' };
}

// ─── STRATEJİLER ───────────────────────────────────────────
function getStratejiler(ogrenciId) {
  var oSheet = getSheet_('Ogrenciler');
  if (!oSheet) return [];
  var oData = oSheet.getDataRange().getValues();
  var durum = 'Pasif';
  for (var i = 1; i < oData.length; i++) { if (oData[i][0] === ogrenciId) { durum = oData[i][3]; break; } }

  var sSheet = getSheet_('Stratejiler');
  if (!sSheet) return [];
  var sData = sSheet.getDataRange().getValues();
  var list = [];
  for (var j = 1; j < sData.length; j++) {
    if (sData[j][4] === durum || sData[j][4] === 'Tümü' || !sData[j][4]) {
      list.push({ id: sData[j][0], baslik: sData[j][1], aciklama: sData[j][2], tip: sData[j][3], hedefDurum: sData[j][4] });
    }
  }
  return list;
}

// ─── GERİ BİLDİRİM ────────────────────────────────────────
function gonderGeriBildirim(ogrenciId, stratejiId, puan, yorum) {
  var sheet = getSheet_('GeriBildirimler');
  if (!sheet) return { error: true };
  sheet.appendRow([generateID_(), ogrenciId, stratejiId, Number(puan), yorum, dt_()]);
  return { basarili: true };
}

// ─── BULUŞLAR ──────────────────────────────────────────────
function ekleBulus(ogrenciId, baslik, aciklama, haz) {
  var sheet = getSheet_('Buluslar');
  if (!sheet) return { error: true };
  sheet.appendRow([generateID_(), ogrenciId, baslik, aciklama, Number(haz), dt_()]);
  return { basarili: true };
}

function getBuluslar(ogrenciId) {
  var sheet = getSheet_('Buluslar');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === ogrenciId) {
      list.push({ id: data[i][0], baslik: data[i][2], aciklama: data[i][3], hazDerecesi: Number(data[i][4]) || 0, tarih: data[i][5] });
    }
  }
  return list;
}

// ─── ANALİTİK (öğrenci) ────────────────────────────────────
function getAnalitik(ogrenciId) {
  var gbSheet = getSheet_('GeriBildirimler');
  var blSheet = getSheet_('Buluslar');
  var gbLabels = [], gbValues = [];
  var blLabels = [], blValues = [];

  if (gbSheet) {
    var gbData = gbSheet.getDataRange().getValues();
    for (var i = gbData.length - 1; i >= 1; i--) {
      if (gbData[i][1] === ogrenciId) {
        gbLabels.push(gbData[i][5] || '');
        gbValues.push(Number(gbData[i][3]) || 0);
      }
    }
  }

  if (blSheet) {
    var blData = blSheet.getDataRange().getValues();
    for (var j = blData.length - 1; j >= 1; j--) {
      if (blData[j][1] === ogrenciId) {
        blLabels.push(blData[j][5] || '');
        blValues.push(Number(blData[j][4]) || 0);
      }
    }
  }

  return { gbLabels: gbLabels, gbValues: gbValues, blLabels: blLabels, blValues: blValues };
}

// ─── HOCA (ÖĞRETMEN) ──────────────────────────────────────
function hgGiris(pin) {
  var sheet = getSheet_('Ayarlar');
  var dogruPin = (sheet && sheet.getRange('B1').getValue()) ? sheet.getRange('B1').getValue().toString() : '1234';
  return { gecerli: pin === dogruPin };
}

function hgGetOgrenciler() {
  var sheet = getSheet_('Ogrenciler');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    list.push({ id: data[i][0], ad: data[i][1], email: data[i][2], durum: data[i][3], puan: Number(data[i][4]) || 0, tarih: data[i][5] });
  }
  return list;
}

function hgStratejiEkle(baslik, aciklama, tip, hedefDurum) {
  var sheet = getSheet_('Stratejiler');
  if (!sheet) return { error: true };
  sheet.appendRow([generateID_(), baslik, aciklama, tip, hedefDurum, dt_()]);
  return { basarili: true };
}

function hgTesvikEkle(baslik, aciklama, puan, stok) {
  var sheet = getSheet_('Tesvikler');
  if (!sheet) return { error: true };
  sheet.appendRow([generateID_(), baslik, aciklama, Number(puan), Number(stok), true, dt_()]);
  return { basarili: true };
}

function hgTesvikSil(tesvikId) {
  var sheet = getSheet_('Tesvikler');
  if (!sheet) return { error: true };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === tesvikId) { sheet.deleteRow(i + 1); return { basarili: true }; }
  }
  return { error: true };
}

function hgStratejiSil(stratejiId) {
  var sheet = getSheet_('Stratejiler');
  if (!sheet) return { error: true };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === stratejiId) { sheet.deleteRow(i + 1); return { basarili: true }; }
  }
  return { error: true };
}

function hgTumGeriBildirimler() {
  var gbSheet = getSheet_('GeriBildirimler');
  var oSheet = getSheet_('Ogrenciler');
  var sSheet = getSheet_('Stratejiler');
  if (!gbSheet) return [];
  var gbData = gbSheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < gbData.length; i++) {
    var ogrAd = '', strBaslik = '';
    if (oSheet) {
      var oData = oSheet.getDataRange().getValues();
      for (var j = 1; j < oData.length; j++) { if (oData[j][0] === gbData[i][1]) { ogrAd = oData[j][1]; break; } }
    }
    if (sSheet) {
      var sData = sSheet.getDataRange().getValues();
      for (var k = 1; k < sData.length; k++) { if (sData[k][0] === gbData[i][2]) { strBaslik = sData[k][1]; break; } }
    }
    list.push({ id: gbData[i][0], ogrenciAd: ogrAd, stratejiBaslik: strBaslik, puan: gbData[i][3], yorum: gbData[i][4], tarih: gbData[i][5] });
  }
  return list;
}

function hgTumBuluslar() {
  var blSheet = getSheet_('Buluslar');
  var oSheet = getSheet_('Ogrenciler');
  if (!blSheet) return [];
  var blData = blSheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < blData.length; i++) {
    var ogrAd = '';
    if (oSheet) {
      var oData = oSheet.getDataRange().getValues();
      for (var j = 1; j < oData.length; j++) { if (oData[j][0] === blData[i][1]) { ogrAd = oData[j][1]; break; } }
    }
    list.push({ id: blData[i][0], ogrenciAd: ogrAd, baslik: blData[i][2], aciklama: blData[i][3], hazDerecesi: blData[i][4], tarih: blData[i][5] });
  }
  return list;
}

function hgGetTumStratejiler() {
  var sheet = getSheet_('Stratejiler');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    list.push({ id: data[i][0], baslik: data[i][1], aciklama: data[i][2], tip: data[i][3], hedefDurum: data[i][4], tarih: data[i][5] });
  }
  return list;
}

function hgGetTumTesvikler() {
  var sheet = getSheet_('Tesvikler');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    list.push({ id: data[i][0], baslik: data[i][1], aciklama: data[i][2], puan: Number(data[i][3]) || 0, stok: Number(data[i][4]) || 0, aktif: data[i][5] });
  }
  return list;
}

function hgAnalitik() {
  var oSheet = getSheet_('Ogrenciler');
  var gbSheet = getSheet_('GeriBildirimler');
  var blSheet = getSheet_('Buluslar');

  var pasif = 0, aktif = 0, hareketli = 0, toplamPuan = 0;
  if (oSheet) {
    var oData = oSheet.getDataRange().getValues();
    for (var i = 1; i < oData.length; i++) {
      var d = oData[i][3];
      if (d === 'Pasif') pasif++;
      else if (d === 'Aktif') aktif++;
      else hareketli++;
      toplamPuan += Number(oData[i][4]) || 0;
    }
  }

  var ortPuan = 0, ortHaz = 0, gbSayisi = 0, blSayisi = 0, toplamHaz = 0;
  if (gbSheet) { var gbData = gbSheet.getDataRange().getValues(); gbSayisi = Math.max(0, gbData.length - 1); }
  if (blSheet) {
    var blData = blSheet.getDataRange().getValues();
    blSayisi = Math.max(0, blData.length - 1);
    for (var k = 1; k < blData.length; k++) { toplamHaz += Number(blData[k][4]) || 0; }
  }

  var topOgr = pasif + aktif + hareketli;
  ortPuan = topOgr > 0 ? Math.round(toplamPuan / topOgr) : 0;
  ortHaz = blSayisi > 0 ? (toplamHaz / blSayisi).toFixed(1) : '0';

  return { pasif: pasif, aktif: aktif, hareketli: hareketli, ortPuan: ortPuan, ortHaz: ortHaz, gbSayisi: gbSayisi, blSayisi: blSayisi };
}
