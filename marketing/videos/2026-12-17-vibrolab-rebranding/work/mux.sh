set -e
FF="${FFMPEG:-ffmpeg}"  # ruta a ffmpeg (variable FFMPEG o ffmpeg en el PATH)
POSTER=$1   # índice del fotograma póster
cp frames/$(printf %04d $POSTER).png poster.png
"$FF" -y -loglevel error -i poster.png -q:v 2 ../brag.jpg
mkdir -p seq && rm -f seq/*.png && cp frames/*.png seq/ && cp poster.png seq/0000.png
"$FF" -y -loglevel error -framerate 30 -i seq/%04d.png -i music.wav -map 0:v -map 1:a \
  -vf "format=rgb24,format=yuv420p" -c:v libx264 -preset slow -crf 18 -profile:v high -movflags +faststart \
  -c:a aac -b:a 192k -t 20 ../brag.mp4
