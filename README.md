# Cylindrical Audio Postfilter demo

Static listening examples for the Jamendo 4.5 kbps postfilter comparison. The page shows placeholders until the listening export is added.

## Publish on GitHub Pages

Create an empty public repository called **cylindrical-audio-postfilter-demo** on GitHub. From this folder run

    git init -b main
    git add .
    git commit -m "Add Jamendo listening demo"
    git remote add origin https://github.com/mariosgly/cylindrical-audio-postfilter-demo.git
    git push -u origin main

In the demo repository, open **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/(root)**, and save. Once published, link to [the demo](https://mariosgly.github.io/cylindrical-audio-postfilter-demo/) from the [project repository](https://github.com/mariosgly/cylindrical-audio-postfilter).

## Add clips

Copy the export's **clips.csv** and numbered WAV directories into **audio/**. Replace the header-only CSV with the exported file and keep the WAV paths relative to it. The resulting layout is

    audio/
      clips.csv
      01/
        original.wav
        ndac.wav
        flowdec-75m.wav
        cartesian.wav
        cylindrical.wav
        disk-large.wav
        disk-small.wav
        distilled.wav
      02/
        ...

Commit the audio directories and CSV together. The page reads the CSV to populate the excerpt selector and players. Publish audio only for excerpts you have permission to share, and include any required artist attribution.

## Add the MP3 baseline

Install FFmpeg with the LAME encoder and run this from the demo folder after copying the listening export.

    python3 tools/add_mp3_baseline.py audio/clips.csv

This encodes every clean original directly to 8 kbps CBR, 24 kHz mono MP3. It places the MP3 beside the original and adds its relative path to the CSV. Commit the updated CSV and the MP3 files with the WAVs.

## Local preview

From this folder run **python3 -m http.server 8000** and open [localhost:8000](http://localhost:8000/).
