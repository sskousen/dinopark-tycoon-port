#!/bin/bash
# Rebuild every decompiled listing. Needs tools/ghidra and tools/jdk.
cd "$(dirname "$0")/.."; R=$PWD
export JAVA_HOME=$(echo $R/tools/jdk/usr/lib/jvm/java-25-openjdk-*) HOME=$R/build/home
python3 scripts/prep.py && python3 scripts/switches.py && rm -rf build/proj/* build/c
$R/tools/ghidra/*/support/analyzeHeadless $R/build/proj dino -import $R/build/DINO.EXE -scriptPath $R/scripts -preScript NoSwitch.java -preScript Prep.java $R/build/funcs.txt -postScript Sig.java -postScript Switches.java $R/build/switches.txt -postScript Dump.java $R/build/c > build/ghidra.log 2>&1
grep 'Dump.java> functions' build/ghidra.log; python3 scripts/dense.py
