# Topics in Quantitative Finance · 2025 夏季讲义

解压后，用 JupyterLab、Jupyter Notebook 或装有 Jupyter 扩展的 VS Code 打开任意 `.ipynb` 即可阅读和编辑。文件名沿用网页名称，`NSD_Lec01` 至 `NSD_Lec07` 为七讲，`deep-hedging.ipynb` 为深度对冲专题。全部插图已嵌入文件。

前 7 讲根据 [qf-slides 仓库的 HTML](https://github.com/vectorpikachu/qf-slides/tree/58944fdf3dc37fbe7fc3cf7b7ee2b4e5767623b3) 重建。网页未保留的隐藏代码、原始单元格分界、环境配置和完整元数据无法从页面确定。正文按标题分成可编辑的 Markdown 单元格，公式沿用页面里的 LaTeX，部分排版会因编辑器而异。第 2 讲有一段独立展示的 Python 示例，已单列为代码单元格，并加上 `skip-execution` 标签。

## 深度对冲专题

本专题依据 Bühler 等（2018）的论文及公开代码撰写。数值实验采用独立编写的 PyTorch 实现，对两种交易费率分别以三个随机种子完成训练。文末提供训练与样本外评估代码。文内图片为本次实验输出。公式中的熵风险比较限于给定的有限样本。完整权重、数据及制图程序见网站的实验压缩包。

## 前 7 讲运行代码前

文件已通过 nbformat 格式校验和 nbconvert 静态导出测试。未执行讲义中的 Python 代码。文件中显示的图表、运行结果、警告与报错来自原页面。建议保留一份副本，再按需在 Python 3 环境中逐段试跑。

- 第 1 讲的数组乘法示例保留了原网页的 `ValueError`。
- 第 3 讲引用 `DDPG` 和 TensorFlow。原页面已有找不到 `DDPG` 包的提示，仓库未包含该模块。
- 第 5 讲部分代码需要访问在线行情服务，或读取仓库未提供的六个文件，分别为 `spx_07252022.csv`、`spxcall_07252022.csv`、`spxput_07252022.csv`、`vixcall_07252022.csv`、`vixput_07252022.csv`、`OxfordManRealizedVolatilityIndices.csv`。
