// Copyright (c) 2026, The CAMO Project. BSD-3-Clause, see LICENSE.
//
// Subscriptions: saved weekly or monthly payments (same rules as Ghillie for phones). Ghillie never sends on its own:
// a due payment is paid with one click, which opens Send filled in; the normal review and confirmation follow.
// The list is kept inside this wallet's own (encrypted) cache file.

import QtQuick 2.9
import QtQuick.Controls 2.0
import QtQuick.Layouts 1.1

import "../components" as MoneroComponents
import "../js/TxUtils.js" as TxUtils
import "../js/Subscriptions.js" as Subs

Rectangle {
    id: root
    color: "transparent"
    property alias subscriptionsHeight: mainLayout.height
    property var items: []
    property string editingId: ""      // "" = new
    property bool editing: false
    property bool formWeekly: false
    property string formError: ""
    property date now: new Date()

    readonly property string storageKey: "ghillie.subscriptions"

    function load() {
        root.items = currentWallet ? Subs.parse(currentWallet.getCacheAttribute(storageKey)) : [];
        root.now = new Date();
    }

    function save(list) {
        root.items = list;
        root.now = new Date();
        appWindow.subscriptionsDue = dueCount();
        if (!currentWallet) return;
        currentWallet.setCacheAttribute(storageKey, Subs.serialize(list));
        currentWallet.storeAsync(function(success) {
            if (!success) appWindow.showStatusMessage(qsTr("Failed to store the wallet"), 3);
        });
    }

    function dueCount() { return Subs.due(root.items, new Date()).length; }

    // called after a send went through: the payment it was opened for counts as paid for this period
    function markPaid(id) { save(Subs.markPaid(root.items, id, new Date())); }

    function pay(s) {
        appWindow.pendingSubscription = { id: s.id, address: s.address, amount: s.amount };
        middlePanel.state = "Transfer";
        middlePanel.transferView.sendTo(s.address, "", s.name, s.amount); // fills address, amount and description
    }

    function openForm(s) {
        root.editingId = s ? s.id : "";
        nameLine.text = s ? s.name : "";
        addressLine.text = s ? s.address : "";
        amountLine.text = s ? s.amount : "";
        root.formWeekly = s ? s.weekly : false;
        var first = s ? Subs.nextDate(s, new Date()) : new Date();
        dateLine.text = Subs.ymd(first);
        root.formError = "";
        root.editing = true;
    }

    function submitForm() {
        var name = nameLine.text.trim();
        var address = addressLine.text.trim();
        var amount = amountLine.text.trim();
        var first = Subs.parseYmd(dateLine.text);
        if (name === "") return root.formError = qsTr("Give it a name, e.g. \"VPN\".") + translationManager.emptyString;
        if (!TxUtils.checkAddress(address, appWindow.persistentSettings.nettype))
            return root.formError = qsTr("That is not a CAMO address for this network.") + translationManager.emptyString;
        if (!/^\d+(\.\d{1,12})?$/.test(amount) || walletManager.amountFromString(amount) <= 0)
            return root.formError = qsTr("Enter the amount in CAMO.") + translationManager.emptyString;
        if (first === null) return root.formError = qsTr("Enter the first payment date as YYYY-MM-DD.") + translationManager.emptyString;
        var old = null;
        for (var i = 0; i < root.items.length; i++) if (root.items[i].id === root.editingId) old = root.items[i];
        var id = root.editingId !== "" ? root.editingId : String(Date.now());
        save(Subs.put(root.items, Subs.make(id, name, address, amount, root.formWeekly, first, old)));
        root.editing = false;
    }

    onVisibleChanged: if (visible) load()

    ColumnLayout {
        id: mainLayout
        anchors.margins: 20
        anchors.topMargin: 40
        anchors.left: parent.left
        anchors.top: parent.top
        anchors.right: parent.right
        spacing: 16

        MoneroComponents.Label {
            fontSize: 32
            text: qsTr("Subscriptions") + translationManager.emptyString
        }

        MoneroComponents.TextPlain {
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            font.pixelSize: 15
            color: MoneroComponents.Style.dimmedFontColor
            text: qsTr("Payments you make every week or every month. Ghillie never pays on its own: when one is due, you check it and confirm it like any send. The list is saved inside this wallet.") + translationManager.emptyString
        }

        MoneroComponents.TextPlain {
            visible: root.items.length === 0 && !root.editing
            Layout.fillWidth: true
            font.pixelSize: 15
            color: MoneroComponents.Style.defaultFontColor
            text: qsTr("No subscriptions yet.") + translationManager.emptyString
        }

        Repeater {
            model: root.editing ? [] : root.items
            delegate: Rectangle {
                property var s: modelData
                property bool due: Subs.isDue(s, root.now)
                Layout.fillWidth: true
                Layout.preferredHeight: row.implicitHeight + 24
                color: "transparent"
                border.width: 1
                border.color: due ? "#F58A1F" : MoneroComponents.Style.inputBorderColorInActive
                radius: 4

                RowLayout {
                    id: row
                    anchors.fill: parent
                    anchors.margins: 12
                    spacing: 12

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 3
                        MoneroComponents.TextPlain {
                            text: s.name
                            font.pixelSize: 17
                            font.bold: true
                            color: MoneroComponents.Style.defaultFontColor
                        }
                        MoneroComponents.TextPlain {
                            text: s.amount + " CAMO · " + Subs.repeatText(s)
                            font.pixelSize: 14
                            color: MoneroComponents.Style.defaultFontColor
                        }
                        MoneroComponents.TextPlain {
                            text: due ? qsTr("DUE NOW") + translationManager.emptyString
                                      : qsTr("Next: %1").arg(Subs.shortDate(Subs.nextDate(s, root.now))) +
                                        (s.paid === Subs.periodOf(s, root.now)
                                            ? (s.weekly ? qsTr(" · paid this week") : qsTr(" · paid this month")) : "") +
                                        translationManager.emptyString
                            font.pixelSize: 13
                            font.bold: due
                            color: due ? "#F58A1F" : MoneroComponents.Style.dimmedFontColor
                        }
                        MoneroComponents.TextPlain {
                            text: s.address.substring(0, 8) + "…" + s.address.substring(s.address.length - 8)
                            font.pixelSize: 12
                            font.family: MoneroComponents.Style.fontMonoMedium.name
                            color: MoneroComponents.Style.dimmedFontColor
                        }
                    }

                    MoneroComponents.StandardButton {
                        small: true
                        primary: false
                        text: qsTr("Edit") + translationManager.emptyString
                        onClicked: root.openForm(s)
                    }
                    MoneroComponents.StandardButton {
                        small: true
                        text: (due ? qsTr("Pay") : qsTr("Pay now")) + translationManager.emptyString
                        onClicked: root.pay(s)
                    }
                }
            }
        }

        MoneroComponents.StandardButton {
            visible: !root.editing
            small: true
            text: qsTr("Add subscription") + translationManager.emptyString
            onClicked: root.openForm(null)
        }

        // ---- add / edit ----
        ColumnLayout {
            visible: root.editing
            Layout.fillWidth: true
            spacing: 14

            MoneroComponents.LabelSubheader {
                Layout.fillWidth: true
                text: (root.editingId === "" ? qsTr("New subscription") : qsTr("Edit subscription")) + translationManager.emptyString
            }
            MoneroComponents.LineEdit {
                id: nameLine
                Layout.fillWidth: true
                labelText: qsTr("Name") + translationManager.emptyString
                placeholderText: qsTr("VPN, hosting, salary…") + translationManager.emptyString
                fontSize: 16
            }
            MoneroComponents.LineEdit {
                id: addressLine
                Layout.fillWidth: true
                labelText: qsTr("Address") + translationManager.emptyString
                fontSize: 14
            }
            MoneroComponents.LineEdit {
                id: amountLine
                Layout.fillWidth: true
                labelText: qsTr("Amount (CAMO)") + translationManager.emptyString
                fontSize: 16
            }
            RowLayout {
                spacing: 24
                MoneroComponents.RadioButton {
                    text: qsTr("Every month") + translationManager.emptyString
                    checked: !root.formWeekly
                    onClicked: root.formWeekly = false
                }
                MoneroComponents.RadioButton {
                    text: qsTr("Every week") + translationManager.emptyString
                    checked: root.formWeekly
                    onClicked: root.formWeekly = true
                }
            }
            MoneroComponents.LineEdit {
                id: dateLine
                Layout.fillWidth: true
                labelText: qsTr("First payment (YYYY-MM-DD)") + translationManager.emptyString
                fontSize: 16
            }
            MoneroComponents.TextPlain {
                property var d: Subs.parseYmd(dateLine.text)
                Layout.fillWidth: true
                font.pixelSize: 13
                color: MoneroComponents.Style.dimmedFontColor
                text: d === null ? "" : root.formWeekly
                      ? qsTr("Then every week on %1.").arg(Subs.WEEKDAYS[Subs.weekday(d) - 1])
                      : d.getDate() > 28
                        ? qsTr("Then every month on day %1 (the last day in shorter months).").arg(d.getDate())
                        : qsTr("Then every month on day %1.").arg(d.getDate())
            }
            MoneroComponents.TextPlain {
                visible: root.formError !== ""
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                font.pixelSize: 14
                color: "#FF6B5E"
                text: root.formError
            }
            RowLayout {
                spacing: 12
                MoneroComponents.StandardButton {
                    small: true
                    text: qsTr("Save") + translationManager.emptyString
                    onClicked: root.submitForm()
                }
                MoneroComponents.StandardButton {
                    small: true
                    primary: false
                    text: qsTr("Cancel") + translationManager.emptyString
                    onClicked: root.editing = false
                }
                MoneroComponents.StandardButton {
                    visible: root.editingId !== ""
                    small: true
                    primary: false
                    text: qsTr("Delete") + translationManager.emptyString
                    onClicked: { root.save(Subs.remove(root.items, root.editingId)); root.editing = false; }
                }
            }
        }
    }
}
