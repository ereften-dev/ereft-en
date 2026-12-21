#!/bin/sh
# Night kitchen and open-fridge light, made from the daylight clips 5 and 7 (no Flow). Run from the repo root.
C=outputs/ma3gonen/episode-01/clips; O=outputs/ma3gonen/new-shots; G=ideas/ma3gonen/props/fridge-glow.png; mkdir -p $O
N="eq=saturation=0.5,curves=all='0/0 0.25/0.07 0.5/0.19 0.75/0.31 1/0.42',colorbalance=rs=-.08:bs=.10:rm=-.16:gm=-.02:bm=.16:rh=-.22:gh=-.02:bh=.18"
E="-an -r 24 -c:v libx264 -preset fast -crf 14 -threads 4 -pix_fmt yuv420p"
for n in 02 05 07; do
  ffmpeg -y -loglevel error -i $C/shot-$n.mp4 -vf "$N" $E $O/night-$n.mp4 &
  ffmpeg -y -loglevel error -i $C/shot-$n.mp4 -loop 1 -framerate 24 -i $G -filter_complex "[0]format=gbrp,split[a][b];[a]$N,format=gbrp[n];[b][1]blend=all_mode=multiply:shortest=1,format=gbrp[w];[n][w]blend=all_mode=screen" $E $O/fridge-$n.mp4 &
done; wait
