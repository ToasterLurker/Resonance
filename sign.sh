#!/bin/bash
set -euo pipefail
umask 077
BT=${BT:-$ANDROID_HOME/build-tools/35.0.0}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
: "${RESONANCE_SIGNING:?Signing secret required}"
export PASS=${RESONANCE_SIGNING%%.*}
printf '%s' "${RESONANCE_SIGNING#*.}" | base64 -d > "$work/key.p12"
unset RESONANCE_SIGNING
"$BT/apksigner" sign --ks "$work/key.p12" --ks-pass env:PASS --out Resonance.apk unsigned.apk
unset PASS
"$BT/apksigner" verify --print-certs Resonance.apk > "$work/check"
grep -Fx "Signer #1 certificate SHA-256 digest: $(cat signing.sha256)" "$work/check"
"$BT/aapt" dump badging Resonance.apk | sed -n "s/^package: name='studio.resonance.live' versionCode='\([0-9]*\)'.*/\1/p" >version.txt
grep -Ex '[1-9][0-9]*' version.txt
