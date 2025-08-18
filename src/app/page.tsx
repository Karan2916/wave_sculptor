"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WaveformChart } from '@/components/waveform-chart';
import { FileUp, Play, Pause, Wand2, Music } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [originalBuffer, setOriginalBuffer] = useState<AudioBuffer | null>(null);
  const [filteredBuffer, setFilteredBuffer] = useState<AudioBuffer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [fileName, setFileName] = useState('');

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const { toast } = useToast();

  const cleanupAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  };
  
  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      try {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        toast({
          variant: "destructive",
          title: "Audio Error",
          description: "Web Audio API is not supported by your browser.",
        });
        return false;
      }
    }
    return true;
  }, [toast]);

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    cleanupAudio();
    const file = event.target.files?.[0];
    if (file && file.type === 'audio/wav') {
      setAudioFile(file);
      setFileName(file.name);
      setFilteredBuffer(null);
      setOriginalBuffer(null);
      setIsLoading(true);

      if (!initAudioContext()) {
        setIsLoading(false);
        return;
      }
      
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const decodedBuffer = await audioContextRef.current?.decodeAudioData(arrayBuffer);
          if (decodedBuffer) {
            setOriginalBuffer(decodedBuffer);
          }
        } catch (error) {
          toast({
            variant: "destructive",
            title: "Error loading file",
            description: "Could not decode the audio file. Please try another .wav file.",
          });
          setAudioFile(null);
          setOriginalBuffer(null);
          setFileName('');
        } finally {
          setIsLoading(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (file) {
      toast({
        variant: "destructive",
        title: "Invalid File Type",
        description: "Please select a .wav file.",
      });
    }
  };

  const applyFilter = async () => {
    if (!originalBuffer || !audioContextRef.current) {
      toast({
        title: "No audio loaded",
        description: "Please load a .wav file first.",
      });
      return;
    }

    cleanupAudio();
    setIsProcessing(true);

    try {
      const offlineContext = new OfflineAudioContext(
        originalBuffer.numberOfChannels,
        originalBuffer.length,
        originalBuffer.sampleRate
      );

      const source = offlineContext.createBufferSource();
      source.buffer = originalBuffer;
      
      const filterChain = [0.5176, 0.7071, 1.9318].reduce((prevNode, qValue) => {
        const filter = offlineContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;
        filter.Q.value = qValue;
        prevNode.connect(filter);
        return filter;
      }, source as AudioNode);

      filterChain.connect(offlineContext.destination);

      source.start(0);
      
      const renderedBuffer = await offlineContext.startRendering();
      setFilteredBuffer(renderedBuffer);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Filtering Error",
        description: "An error occurred while applying the filter.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlayPause = useCallback(() => {
    if (!initAudioContext()) return;

    if (isPlaying) {
      cleanupAudio();
    } else {
      const bufferToPlay = filteredBuffer || originalBuffer;
      if (!bufferToPlay) {
        toast({
          title: "No audio to play",
          description: "Load an audio file to play.",
        });
        return;
      }
      
      if(audioContextRef.current!.state === 'suspended') {
        audioContextRef.current!.resume();
      }

      const sourceNode = audioContextRef.current!.createBufferSource();
      sourceNode.buffer = bufferToPlay;
      sourceNode.connect(audioContextRef.current!.destination);
      sourceNode.onended = () => {
        setIsPlaying(false);
        sourceNodeRef.current = null;
      };
      sourceNode.start(0);
      sourceNodeRef.current = sourceNode;
      setIsPlaying(true);
    }
  }, [isPlaying, filteredBuffer, originalBuffer, toast, initAudioContext]);

  return (
      <div className="flex flex-col min-h-screen bg-background text-foreground font-body">
        <header className="p-4 border-b border-border shadow-sm sticky top-0 bg-background/80 backdrop-blur-sm z-10">
          <div className="container mx-auto flex items-center gap-4">
            <Music className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-primary font-headline">WaveSculptor</h1>
          </div>
        </header>

        <main className="flex-1 container mx-auto p-4 md:p-8 space-y-8">
          <Card className="shadow-lg animate-in fade-in duration-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <FileUp className="h-6 w-6 text-accent" />
                <span>Load Audio</span>
              </CardTitle>
              <CardDescription>Select a .wav file to begin sculpting your sound.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col md:flex-row items-center gap-4">
              <Label htmlFor="audio-upload" className="w-full">
                <Input id="audio-upload" type="file" accept=".wav" onChange={handleFileChange} className="w-full cursor-pointer file:text-primary file:font-semibold hover:file:bg-secondary" />
              </Label>
              {fileName && <p className="text-sm text-muted-foreground truncate shrink-0">Loaded: {fileName}</p>}
            </CardContent>
          </Card>
          
          <div className="grid md:grid-cols-2 gap-8 animate-in fade-in-0 slide-in-from-bottom-5 duration-500 delay-200 fill-mode-both">
            <WaveformChart title="Original Waveform" data={originalBuffer?.getChannelData(0) ?? []} isLoading={isLoading} />
            <WaveformChart title="Filtered Waveform" data={filteredBuffer?.getChannelData(0) ?? []} isLoading={isProcessing} />
          </div>

          <Card className="shadow-lg animate-in fade-in-0 slide-in-from-bottom-5 duration-500 delay-300 fill-mode-both">
            <CardHeader>
              <CardTitle className="text-2xl">Controls</CardTitle>
              <CardDescription>Apply the filter and play the results.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
                <Button onClick={applyFilter} disabled={!originalBuffer || isProcessing || isLoading} className="w-full sm:w-auto bg-accent hover:bg-accent/90">
                    <Wand2 className="mr-2 h-4 w-4" />
                    {isProcessing ? 'Filtering...' : 'Apply 6th-Order Filter'}
                </Button>
                <Button onClick={handlePlayPause} disabled={!originalBuffer || isLoading || isProcessing} className="w-full sm:w-auto">
                    {isPlaying ? <><Pause className="mr-2 h-4 w-4" /> Pause</> : <><Play className="mr-2 h-4 w-4" /> Play</>}
                </Button>
            </CardContent>
          </Card>
        </main>
        <footer className="p-4 border-t border-border mt-8">
            <div className="container mx-auto text-center text-sm text-muted-foreground">
                <p>WaveSculptor - Audio Filtering Playground</p>
            </div>
        </footer>
      </div>
  );
}
