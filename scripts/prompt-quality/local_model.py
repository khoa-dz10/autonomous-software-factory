"""Local llama.cpp inference adapter reused from the existing ASF prompt benchmark."""
import hashlib
import os
import re
import subprocess
import time

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def count(pattern, log):
    match = re.search(pattern, log, re.IGNORECASE)
    return int(match.group(1)) if match else None


def run_model(args, prompt, prompt_file):
    chat_format = getattr(args, "chat_format", "qwen-chatml")
    if chat_format in ("qwen-chatml", "qwen3-no-think"):
        user_suffix = " /no_think" if chat_format == "qwen3-no-think" else ""
        assistant_prefix = "<think>\n\n</think>\n\n" if chat_format == "qwen3-no-think" else ""
        framed = (f"<|im_start|>system\nYou are a helpful assistant.<|im_end|>\n"
                  f"<|im_start|>user\n{prompt}{user_suffix}<|im_end|>\n"
                  f"<|im_start|>assistant\n{assistant_prefix}")
    else:
        framed = prompt
    prompt_file.write_text(framed, encoding="utf-8")
    command = [str(args.engine), "-m", str(args.model), "-f", str(prompt_file),
               "-no-cnv", "--no-display-prompt", "--no-warmup",
               "--temp", "0", "-s", "42", "-t", "4", "-c", "2048", "-n", str(args.predict)]
    env = {k: v for k, v in os.environ.items()
           if not any(s in k.upper() for s in ("API_KEY", "APIKEY", "TOKEN", "SECRET", "PASSWORD", "CREDENTIAL"))}
    start = time.perf_counter()
    try:
        result = subprocess.run(command, stdin=subprocess.DEVNULL, capture_output=True,
                                encoding="utf-8", errors="replace", timeout=args.timeout, env=env)
        answer, log = result.stdout.strip().removesuffix("[end of text]").rstrip(), result.stderr
        error = None if result.returncode == 0 and answer else f"exit={result.returncode}, empty={not bool(answer)}"
    except subprocess.TimeoutExpired as exc:
        answer, log, error = "", "", "timeout"
    prompt_tokens = count(r"prompt eval time.*?/\s*(\d+)\s+tokens", log)
    sampler_tokens = count(r"samplers time.*?/\s*(\d+)\s+tokens", log)
    # llama.cpp b13435 counts prompt and generated tokens in the sampler total.
    generated = (sampler_tokens - prompt_tokens
                 if sampler_tokens is not None and prompt_tokens is not None and sampler_tokens >= prompt_tokens
                 else None)
    return {
        "answer": answer, "error": error, "seconds": round(time.perf_counter() - start, 3),
        "prompt_tokens": prompt_tokens, "sampler_tokens": sampler_tokens,
        "generated_tokens_estimate": generated,
        "log": log,
    }
