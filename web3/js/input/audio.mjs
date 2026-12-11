import { CN_base_input } from "./base_input.mjs"
import { CN_common } from "../common.mjs"
import { CN_modal_message } from "../modal/message.mjs"

/**
 * Audio input
 * @event complete(blob)
 * @event timeout
 */
export class CN_input_audio extends CN_base_input {
  #audio_type = "ogg";
  #recording_in_progress = false;
  #record_div_el;
  #record_btn_el;
  #audio_level_el;

  #time_limit = 60000; // miliseconds
  #timeout_promise = null;
  #audio_context = null;
  #audio_in = null;
  #analyser = null;
  #input_volume = 0;
  #input_volume_promise = null;

  // for ogg format
  #media_recorder = null;

  // for wav format
  #channel_count = 1;
  #bits_per_sample = 16;
  #chunks = [];
  #processor = null;

  // getters and setters
  get_audio_type() { return this.#audio_type; }
  set_audio_type(type) {
    if (!["ogg", "wav"].includes(type)) throw new Error(`Tried to set invalid audio input type "${type}"`);
    this.#audio_type = type;
  }

  /**
   * Extent parent method
   */
  set_disabled(disabled) {
    super.set_disabled(disabled);
    this.constructor.set_hidden(this.#record_div_el, disabled);
  }

  /**
   * Extent parent method
   */
  update_element() {
    super.update_element();

    this.#record_btn_el.querySelector("span").innerHTML = this.#recording_in_progress ? "Stop" : "Record";
    this.#record_btn_el.querySelector("i").classList.replace(
      this.#recording_in_progress ? "bi-record2-fill" : "bi-stop-fill",
      this.#recording_in_progress ? "bi-stop-fill" : "bi-record2-fill"
    );
    this.constructor.set_hidden(this.get_control_element(), this.#recording_in_progress);
    this.constructor.set_hidden(this.#audio_level_el, !this.#recording_in_progress);
  }

  /**
   * Replace parent method
   */
  async validate() {
    // no validation required
    return true;
  }


  /**
   * Extent parent method
   */
  async set_value(value, value_for_record = undefined) {
    // detect the audio type when setting the value
    if (CN_common.is_string(value)) {
      const response = await fetch(value);
      const content_type = response.headers.get("content-type");
      if (content_type.match(/ogg$/)) {
        this.set_audio_type("ogg");
      } else if (content_type.match(/wav$/)) {
        this.set_audio_type("wav");
      }
    }
    await super.set_value(value, value_for_record);
  }

  /**
   * Extent parent method
   */
  _create_control_element() {
    return this.constructor.html(
      '<audio controls="" class="form-control w-100 p-0" style="height: 38px;"></audio>'
    );
  }

  /**
   * Extent parent method
   */
  _create_element() {
    const el = super._create_element();

    const control_div_el = this.get_control_div_element();
    this.#record_div_el = this.constructor.html('<div name="record" class="col-3 me-2"></div>');
    this.#record_btn_el = this.constructor.html(`
      <button type="button" class="btn btn-light btn-outline-primary w-100">
        <span>Record</span>
        <i class="bi bi-record2-fill"></i>
      </button>
    `);
    this.#record_btn_el.addEventListener("click", async () => {
      if (this.#recording_in_progress) {
        this.#stop_recording();
      } else {
        await this.#start_recording();
      }
      this.update_element();
    });
    this.#record_div_el.append(this.#record_btn_el);
    control_div_el.prepend(this.#record_div_el);
    control_div_el.classList.add("d-flex");

    this.#audio_level_el = this.constructor.html(`
      <div
        class="border border-1 border-primary w-100 fs-6 pe-2"
        style="align-content: center; text-align: right; background: lightgray; height: 38px;"
      >
        <div
          name="level"
          style="background-color: red; width: 0%; transition: none; float: left; height: 100%;"
        ></div>
      </div>
    `);
    control_div_el.append(this.#audio_level_el);

    return el;
  }

  /**
   * ADD DOCS
   */
  async #start_recording() {
    try {
      this.#timeout_promise = null;

      if( null == this.#audio_context ) {
        this.#audio_context = new AudioContext();
        this.#analyser = this.#audio_context.createAnalyser();
      }

      // make sure we have an audio media device
      await navigator.mediaDevices.getUserMedia({ audio: true });
      let device_response = await navigator.mediaDevices.enumerateDevices();
      if (0 == device_response.length || !device_response[0].deviceId) {
        throw new Error("No audio media device found.");
      }

      const stream_params = {
        audio: { deviceId: { exact: device_response[0].deviceId } },
      };

      if ("wav" == this.#audio_type) {
        stream_params.audio = {
          ...stream_params.audio,
          ...{
            channelCount: this.#channel_count,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          },
        }
      }

      const stream = await navigator.mediaDevices.getUserMedia(stream_params);
      this.#audio_in = this.#audio_context.createMediaStreamSource(stream);
      this.#audio_in.connect(this.#analyser);

      if ("ogg" == this.#audio_type) {
        this.#media_recorder = new MediaRecorder(stream);

        let chunks = [];
        this.#media_recorder.ondataavailable = (event) => {
          chunks.push(event.data);
        }
        this.#media_recorder.onstop = (event) => {
          const blob = new Blob(chunks, {"type": "audio/ogg"});
          this.set_value(window.URL.createObjectURL(blob));
          this.run_event_listeners("complete", blob);
          chunks = [];
        };

        this.#media_recorder.start();
      } else if ("wav" == this.#audio_type) {
        // connect a processor to collect audio data
        this.#processor = this.#audio_context.createScriptProcessor(4096, 1, 1);
        this.#chunks = [];
        this.#processor.onaudioprocess = (e) => {
          this.#chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        };
        this.#audio_in.connect(this.#processor);
        this.#processor.connect(this.#audio_context.destination);
      }

      this.#recording_in_progress = true;

      // automatically stop after the time limit has elapsed
      this.#timeout_promise = setTimeout(() => {
        this.run_event_listeners("timeout");
        this.#stop_recording();
      }, this.#time_limit);

      // start recording the audio level
      this.#input_volume_promise = setInterval(() => {
        if (this.#analyser) {
          let bufferLength = this.#analyser.frequencyBinCount;
          let dataArray = new Uint8Array(bufferLength);
          this.#analyser.getByteFrequencyData(dataArray);
          let total = 0;
          for (let i = 0; i < 255; i++) { total += dataArray[i] * dataArray[i]; }
          this.#input_volume = Math.sqrt(total / bufferLength) / 128;
        } else {
          this.#input_volume = 0;
        }
        this.#audio_level_el.querySelector("div[name=level]").style.width = `${100 * this.#input_volume}%`;
      }, 20);
    } catch (err) {
      CN_modal_message.create_and_open({
        header_class: "text-bg-danger",
        title: "Unable to start recording",
        message: err.name.match(/Overconstrained/) ?  "The audio device is in use by another application." : err,
      }).show();
    }
  }

  /**
   * ADD DOCS
   */
  #stop_recording() {
    if ("ogg" == this.#audio_type) {
      // cancel the timeout
      clearTimeout(this.#timeout_promise);

      if (this.#input_volume_promise) {
        clearInterval(this.#input_volume_promise);
        this.#input_volume_promise = null;
      }
      this.#input_volume = 0;
      this.#media_recorder.stop();
      this.#audio_in.disconnect();
      this.#recording_in_progress = false;
    } else if ("wav" == this.#audio_type) {
      // Step 1: Concatenate Float32Array chunks
      const totalLength = this.#chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const samples = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of this.#chunks) {
        samples.set(chunk, offset);
        offset += chunk.length;
      }

      // cancel the timeout
      clearTimeout(this.#timeout_promise);
      if (this.#input_volume_promise) {
        clearInterval(this.#input_volume_promise);
        this.#input_volume_promise = null;
      }
      this.#input_volume = 0;
      const sample_rate = this.#audio_context.sampleRate;

      // disconnect everything
      this.#analyser.disconnect();
      this.#analyser = null;
      this.#processor.disconnect();
      this.#processor = null;
      this.#audio_in.disconnect();
      this.#audio_in = null;
      this.#audio_context.close();
      this.#audio_context = null;
      this.#recording_in_progress = false;
      this.#chunks = [];

      // Step 2: Convert Float32 samples to 16-bit PCM
      const pcm_buffer = new ArrayBuffer(samples.length * 2);
      const pcm_view = new DataView(pcm_buffer);
      for (let i = 0; i < samples.length; i++) {
        let s = Math.max(-1, Math.min(1, samples[i]));
        pcm_view.setInt16(
          i * 2,
          s < 0 ? s * 0x8000 : s * 0x7FFF,
          true // little-endian
        );
      }

      // Step 3: Create WAV header (44 bytes for the header + the buffer length)
      const header_length = 44;
      const wav_buffer = new ArrayBuffer(header_length + pcm_buffer.byteLength);
      const wav_view = new DataView(wav_buffer);
      function write_string(view, offset, string) {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      }

      // RIFF chunk ("RIFF" + filesize-8 + "WAVE
      write_string(wav_view, 0, "RIFF");
      wav_view.setUint32(4, header_length + pcm_buffer.byteLength - 8, true);
      write_string(wav_view, 8, "WAVE");

      // fmt chunk
      write_string(wav_view, 12, "fmt ");
      wav_view.setUint32(16, 16, true); // PCM format chunk size
      wav_view.setUint16(20, 1, true);  // PCM
      wav_view.setUint16(22, this.#channel_count, true);
      wav_view.setUint32(24, sample_rate, true);
      // byte rate is calculated from the sample rate, channels and bits per sample
      wav_view.setUint32(28, sample_rate * this.#channel_count * this.#bits_per_sample / 8, true);
      // block align is calculated from the channels and bits per sample only
      wav_view.setUint16(32, this.#channel_count * this.#bits_per_sample / 8, true);
      wav_view.setUint16(34, this.#bits_per_sample, true);

      // data chunk
      write_string(wav_view, 36, "data");
      wav_view.setUint32(40, pcm_buffer.byteLength, true);

      // Copy PCM data after header
      new Uint8Array(wav_buffer, 44).set(new Uint8Array(pcm_buffer));

      // Step 4: Create Blob
      const blob = new Blob([wav_buffer], { type: "audio/wav" });
      this.set_value(window.URL.createObjectURL(blob));
      this.run_event_listeners("complete", blob);
    }
  }
}
