#!/bin/bash
set -e
cd "$(dirname "$0")"

LEVEL_COLOURS=(2fd16b a6e22e ff9500 ff1f1f c400ff)
BRAND_COLOUR=ffd400

render() {
    for size in 16 32 48 128; do
        magick -background none -density 384 "$1" -resize ${size}x${size} "$2$size.png"
    done
}

render icon.svg icon
recoloured=$(mktemp --suffix=.svg)
for level in "${!LEVEL_COLOURS[@]}"; do
    sed "s/#$BRAND_COLOUR/#${LEVEL_COLOURS[$level]}/g" icon.svg > "$recoloured"
    render "$recoloured" "level-$level-"
done
rm "$recoloured"
